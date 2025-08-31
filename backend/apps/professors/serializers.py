# apps/professors/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.db.models import Avg
from apps.courses.models import Course, CourseEnrollment, Assignment, AssignmentSubmission

User = get_user_model()

class ProfessorCourseSerializer(serializers.ModelSerializer):
    """Serializer for professor's courses"""
    student_count = serializers.IntegerField(read_only=True)
    completion_rate = serializers.SerializerMethodField()
    
    class Meta:
        model = Course
        fields = [
            'id', 'course_name', 'course_code', 'description', 'credits',
            'student_count', 'status', 'completion_rate', 'department',
            'max_students', 'enrolled_students', 'tuition_fee',
            'created_at', 'updated_at'
        ]
    
    def get_completion_rate(self, obj):
        """Calculate course completion rate"""
        total_assignments = Assignment.objects.filter(course=obj).count()
        if total_assignments == 0:
            return 0
        
        completed_assignments = AssignmentSubmission.objects.filter(
            assignment__course=obj,
            grade__isnull=False
        ).values('assignment').distinct().count()
        
        return round((completed_assignments / total_assignments) * 100, 1)


class ProfessorStudentCourseSerializer(serializers.Serializer):
    """Serializer for student's course enrollment"""
    courseId = serializers.IntegerField(source='course.id')
    courseName = serializers.CharField(source='course.course_name')
    courseCode = serializers.CharField(source='course.course_code')
    currentGrade = serializers.SerializerMethodField()
    attendance = serializers.SerializerMethodField()
    status = serializers.CharField()
    lastActivity = serializers.SerializerMethodField()
    
    def get_currentGrade(self, obj):
        """Get student's current grade in this course"""
        submissions = AssignmentSubmission.objects.filter(
            student=obj.student,
            assignment__course=obj.course,
            grade__isnull=False
        )
        if submissions.exists():
            return round(submissions.aggregate(avg=Avg('grade'))['avg'], 1)
        return 0
    
    def get_attendance(self, obj):
        """Get student's attendance rate"""
        return obj.attendance_rate
    
    def get_lastActivity(self, obj):
        """Get student's last activity date"""
        last_submission = AssignmentSubmission.objects.filter(
            student=obj.student,
            assignment__course=obj.course
        ).order_by('-submitted_at').first()
        
        if last_submission:
            return last_submission.submitted_at.date()
        return obj.enrollment_date.date()


class ProfessorStudentSerializer(serializers.ModelSerializer):
    """Serializer for students in professor's courses"""
    courses = serializers.SerializerMethodField()
    gpa = serializers.SerializerMethodField()
    performance_indicators = serializers.SerializerMethodField()
    academic_history = serializers.SerializerMethodField()
    grade_history = serializers.SerializerMethodField()
    attendance_history = serializers.SerializerMethodField()
    student_id = serializers.CharField()
    
    class Meta:
        model = User
        fields = [
            'id', 'student_id', 'first_name', 'last_name', 'email',
            'phone', 'gpa', 'courses', 'performance_indicators',
            'academic_history', 'grade_history', 'attendance_history'
        ]
    
    def get_courses(self, obj):
        """Get student's enrolled courses with professor"""
        professor = self.context.get('request').user
        enrollments = CourseEnrollment.objects.filter(
            student=obj,
            course__professor=professor,
            status='ENROLLED'
        )
        return ProfessorStudentCourseSerializer(enrollments, many=True).data
    
    def get_gpa(self, obj):
        """Calculate student's GPA"""
        professor = self.context.get('request').user
        submissions = AssignmentSubmission.objects.filter(
            student=obj,
            assignment__course__professor=professor,
            grade__isnull=False
        )
        
        if submissions.exists():
            avg_score = submissions.aggregate(avg=Avg('grade'))['avg']
            # Convert percentage to 4.0 scale
            return round((avg_score / 100) * 4, 2) if avg_score else 0
        return 0
    
    def get_performance_indicators(self, obj):
        """Get performance indicators for the student"""
        professor = self.context.get('request').user
        submissions = AssignmentSubmission.objects.filter(
            student=obj,
            assignment__course__professor=professor,
            grade__isnull=False
        ).order_by('-graded_at')
        
        if not submissions.exists():
            return {
                'riskLevel': 'Unknown',
                'trend': 'No Data',
                'strengths': [],
                'weaknesses': [],
                'recommendations': []
            }
        
        recent_grades = list(submissions[:5].values_list('grade', flat=True))
        avg_grade = sum(recent_grades) / len(recent_grades)
        
        # Determine trend
        if len(recent_grades) >= 3:
            recent_avg = sum(recent_grades[:3]) / 3
            older_avg = sum(recent_grades[3:]) / len(recent_grades[3:]) if len(recent_grades) > 3 else recent_avg
            
            if recent_avg > older_avg + 5:
                trend = 'Improving'
            elif recent_avg < older_avg - 5:
                trend = 'Declining'
            else:
                trend = 'Stable'
        else:
            trend = 'Stable'
        
        # Determine risk level
        if avg_grade >= 85:
            risk_level = 'Low'
        elif avg_grade >= 70:
            risk_level = 'Medium'
        else:
            risk_level = 'High'
        
        # Basic strengths and weaknesses analysis
        strengths = []
        weaknesses = []
        recommendations = []
        
        if avg_grade >= 90:
            strengths.extend(['Excellent Performance', 'Consistent High Scores'])
            recommendations.append('Consider advanced coursework')
        elif avg_grade >= 80:
            strengths.append('Good Academic Performance')
            recommendations.append('Continue current study habits')
        else:
            weaknesses.append('Below Average Performance')
            recommendations.extend(['Extra study sessions recommended', 'Consider tutoring'])
        
        return {
            'riskLevel': risk_level,
            'trend': trend,
            'strengths': strengths,
            'weaknesses': weaknesses,
            'recommendations': recommendations
        }
    
    def get_academic_history(self, obj):
        """Get student's academic history"""
        # This would typically come from a separate model
        # For now, return mock data based on student's enrollment
        return [
            {
                'semester': 'Fall 2023',
                'gpa': 3.2,
                'credits': 18,
                'status': 'Completed'
            },
            {
                'semester': 'Spring 2023',
                'gpa': 3.6,
                'credits': 17,
                'status': 'Completed'
            }
        ]
    
    def get_grade_history(self, obj):
        """Get student's grade history over time"""
        professor = self.context.get('request').user
        submissions = AssignmentSubmission.objects.filter(
            student=obj,
            assignment__course__professor=professor,
            grade__isnull=False
        ).order_by('graded_at')
        
        # Group by month and calculate average
        monthly_grades = {}
        for submission in submissions:
            month_key = submission.graded_at.strftime('%b')
            if month_key not in monthly_grades:
                monthly_grades[month_key] = []
            monthly_grades[month_key].append(submission.grade)
        
        history = []
        for month, scores in monthly_grades.items():
            history.append({
                'month': month,
                'grade': round(sum(scores) / len(scores), 1)
            })
        
        return history[-5:]  # Last 5 months
    
    def get_attendance_history(self, obj):
        """Get student's attendance history"""
        # Placeholder - implement based on your attendance system
        return [
            {'month': 'Sep', 'attendance': 88},
            {'month': 'Oct', 'attendance': 90},
            {'month': 'Nov', 'attendance': 92},
            {'month': 'Dec', 'attendance': 85},
            {'month': 'Jan', 'attendance': 90}
        ]


class ProfessorGradeSerializer(serializers.ModelSerializer):
    """Serializer for grades"""
    student_name = serializers.SerializerMethodField()
    student_id = serializers.CharField(source='student.student_id', read_only=True)
    course_code = serializers.CharField(source='assignment.course.course_code', read_only=True)
    assignment_title = serializers.CharField(source='assignment.title', read_only=True)
    
    class Meta:
        model = AssignmentSubmission
        fields = [
            'id', 'student_id', 'student_name', 'course_code',
            'assignment_title', 'grade', 'feedback', 'graded_at',
            'submitted_at', 'is_late'
        ]
    
    def get_student_name(self, obj):
        return f"{obj.student.first_name} {obj.student.last_name}"


class RecentGradeSerializer(serializers.Serializer):
    """Serializer for recent grading activity"""
    id = serializers.IntegerField()
    student = serializers.CharField()
    student_id = serializers.CharField()
    course = serializers.CharField()
    assignment = serializers.CharField()
    grade = serializers.FloatField(allow_null=True)
    status = serializers.CharField()
    submitted_at = serializers.DateTimeField()


class UpcomingClassSerializer(serializers.Serializer):
    """Serializer for upcoming classes"""
    id = serializers.IntegerField()
    course = serializers.CharField()
    course_name = serializers.CharField()
    time = serializers.CharField()
    room = serializers.CharField()
    date = serializers.CharField()
    students = serializers.IntegerField()


class PerformanceDataSerializer(serializers.Serializer):
    """Serializer for course performance data"""
    course = serializers.CharField()
    avgGrade = serializers.FloatField()
    submissions = serializers.IntegerField()


class GradeDistributionSerializer(serializers.Serializer):
    """Serializer for grade distribution data"""
    grade = serializers.CharField()
    count = serializers.IntegerField()
    percentage = serializers.FloatField()


class ProfessorDashboardSerializer(serializers.Serializer):
    """Main serializer for professor dashboard"""
    totalCourses = serializers.IntegerField()
    totalStudents = serializers.IntegerField()
    pendingGrades = serializers.IntegerField()
    todaysClasses = serializers.IntegerField()
    courseCompletion = serializers.IntegerField()
    studentSatisfaction = serializers.IntegerField()
    courses = ProfessorCourseSerializer(many=True)
    performanceData = PerformanceDataSerializer(many=True)
    gradeDistribution = GradeDistributionSerializer(many=True)
    recentGrades = RecentGradeSerializer(many=True)
    upcomingClasses = UpcomingClassSerializer(many=True)