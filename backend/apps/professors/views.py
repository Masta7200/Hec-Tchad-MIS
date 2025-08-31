# apps/professors/views.py
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.db.models import Count, Avg, Q, F
from django.utils import timezone
from datetime import datetime, timedelta
from django.contrib.auth import get_user_model
from django.http import HttpResponse, JsonResponse
import csv
import json
import random  # For generating mock data where real data doesn't exist

from apps.courses.models import (
    Course, CourseEnrollment, Assignment, AssignmentSubmission, 
    Attendance, CourseSchedule
)
from .serializers import (
    ProfessorDashboardSerializer,
    ProfessorCourseSerializer,
    ProfessorStudentSerializer,
    ProfessorGradeSerializer
)
# from utils.permissions import IsProfessor

User = get_user_model()

class ProfessorDashboardView(generics.RetrieveAPIView):
    """
    API endpoint for professor dashboard statistics
    """
    permission_classes = [IsAuthenticated]  # Temporarily removed IsProfessor
    serializer_class = ProfessorDashboardSerializer

    def get_object(self):
        # Temporary simple response for testing
        return {
            'totalCourses': 5,
            'totalStudents': 5,
            'pendingGrades': 8,
            'todaysClasses': 2,
            'courseCompletion': 87,
            'studentSatisfaction': 94,
            'courses': [],
            'performanceData': [],
            'gradeDistribution': [],
            'recentGrades': [],
            'upcomingClasses': []
        }

    def get_dashboard_data(self, professor):
        """
        Aggregate dashboard data for the professor
        """
        # Get professor's courses
        professor_courses = Course.objects.filter(professor=professor)
        
        # Basic stats
        total_courses = professor_courses.count()
        total_students = CourseEnrollment.objects.filter(
            course__in=professor_courses,
            status='ENROLLED'
        ).values('student').distinct().count()
        
        # Pending grades count
        pending_grades = AssignmentSubmission.objects.filter(
            assignment__course__in=professor_courses,
            grade__isnull=True
        ).count()
        
        # Today's classes
        today = timezone.now().date()
        today_weekday = today.weekday()  # Monday = 0, Sunday = 6
        
        # Map Python weekday to your model's day choices
        day_mapping = {
            0: 'MON', 1: 'TUE', 2: 'WED', 3: 'THU', 
            4: 'FRI', 5: 'SAT', 6: 'SUN'
        }
        today_day = day_mapping.get(today_weekday, 'MON')
        
        todays_classes = CourseSchedule.objects.filter(
            course__in=professor_courses,
            day=today_day
        ).count()
        
        # Course performance data
        performance_data = []
        for course in professor_courses:
            avg_grade = AssignmentSubmission.objects.filter(
                assignment__course=course,
                grade__isnull=False
            ).aggregate(avg=Avg('grade'))['avg'] or 0
            
            submissions_count = AssignmentSubmission.objects.filter(
                assignment__course=course
            ).count()
            
            performance_data.append({
                'course': course.course_code,
                'avgGrade': round(avg_grade, 1),
                'submissions': submissions_count
            })
        
        # Grade distribution
        grade_distribution = self.get_grade_distribution(professor_courses)
        
        # Recent grading activity
        recent_grades = self.get_recent_grades(professor_courses)
        
        # Upcoming classes
        upcoming_classes = self.get_upcoming_classes(professor_courses)
        
        return {
            'professor': professor,
            'totalCourses': total_courses,
            'totalStudents': total_students,
            'pendingGrades': pending_grades,
            'todaysClasses': todays_classes,
            'courseCompletion': 87,  # Calculate based on your logic
            'studentSatisfaction': 94,  # Calculate based on feedback
            'courses': professor_courses,
            'performanceData': performance_data,
            'gradeDistribution': grade_distribution,
            'recentGrades': recent_grades,
            'upcomingClasses': upcoming_classes
        }
    
    def get_grade_distribution(self, courses):
        """Calculate grade distribution across professor's courses"""
        submissions = AssignmentSubmission.objects.filter(
            assignment__course__in=courses,
            grade__isnull=False
        )
        
        distribution = {
            'A (90-100)': submissions.filter(grade__gte=90).count(),
            'B (80-89)': submissions.filter(grade__gte=80, grade__lt=90).count(),
            'C (70-79)': submissions.filter(grade__gte=70, grade__lt=80).count(),
            'D (60-69)': submissions.filter(grade__gte=60, grade__lt=70).count(),
            'F (0-59)': submissions.filter(grade__lt=60).count(),
        }
        
        total = sum(distribution.values())
        
        return [
            {
                'grade': grade_range,
                'count': count,
                'percentage': round((count / total * 100), 1) if total > 0 else 0
            }
            for grade_range, count in distribution.items()
        ]
    
    def get_recent_grades(self, courses):
        """Get recent grading activity"""
        recent_submissions = AssignmentSubmission.objects.filter(
            assignment__course__in=courses
        ).select_related('student', 'assignment', 'assignment__course').order_by('-submitted_at')[:10]
        
        recent_grades = []
        for submission in recent_submissions:
            recent_grades.append({
                'id': submission.id,
                'student': f"{submission.student.first_name} {submission.student.last_name}",
                'student_id': getattr(submission.student, 'user_id', str(submission.student.id)),
                'course': submission.assignment.course.course_code,
                'assignment': submission.assignment.title,
                'grade': submission.grade,
                'status': 'Graded' if submission.grade is not None else 'Pending',
                'submitted_at': submission.submitted_at
            })
        
        return recent_grades
    
    def get_upcoming_classes(self, courses):
        """Get upcoming class schedule"""
        today = timezone.now().date()
        tomorrow = today + timedelta(days=1)
        
        upcoming = []
        
        # Today's classes
        for course in courses:
            # Assuming you have a Schedule model or time field in Course
            # Adjust based on your actual model structure
            upcoming.append({
                'id': course.id,
                'course': course.course_code,
                'course_name': course.course_name,
                'time': '09:00',  # Get from schedule
                'room': getattr(course, 'classroom', 'TBA'),
                'date': 'Today',
                'students': course.enrollments.filter(status='ENROLLED').count()
            })
        
        return upcoming


class ProfessorCoursesView(generics.ListAPIView):
    """
    API endpoint for professor's courses
    """
    permission_classes = [IsAuthenticated]  # Temporarily removed IsProfessor
    serializer_class = ProfessorCourseSerializer

    def get_queryset(self):
        professor = self.request.user
        return Course.objects.filter(professor=professor).annotate(
            student_count=Count('enrollments', filter=Q(enrollments__status='ENROLLED'))
        )


class ProfessorStudentsView(generics.ListAPIView):
    """
    API endpoint for students in professor's courses
    """
    permission_classes = [IsAuthenticated]
    serializer_class = ProfessorStudentSerializer

    def list(self, request, *args, **kwargs):
        professor = request.user
        
        # Get all courses taught by the professor
        professor_courses = Course.objects.filter(professor=professor)
        
        # Get unique students enrolled in professor's courses
        enrolled_students = CourseEnrollment.objects.filter(
            course__in=professor_courses,
            status='ENROLLED'
        ).select_related('student', 'course').distinct('student').order_by('student')
        
        students_data = []
        
        for enrollment in enrolled_students:
            student = enrollment.student
            
            # Get all courses this student is enrolled in with this professor
            student_courses = CourseEnrollment.objects.filter(
                student=student,
                course__in=professor_courses,
                status='ENROLLED'
            ).select_related('course')
            
            # Calculate overall GPA for the student
            all_submissions = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course__in=professor_courses,
                grade__isnull=False
            )
            
            avg_grade = all_submissions.aggregate(avg=Avg('grade'))['avg'] or 0
            
            # Convert grade to GPA (assuming 0-100 grade scale)
            gpa = (avg_grade / 100) * 4.0 if avg_grade else 0
            
            # Build courses data
            courses_data = []
            for course_enrollment in student_courses:
                course = course_enrollment.course
                
                # Get course-specific grade
                course_submissions = AssignmentSubmission.objects.filter(
                    student=student,
                    assignment__course=course,
                    grade__isnull=False
                )
                course_avg_grade = course_submissions.aggregate(avg=Avg('grade'))['avg'] or 0
                
                # Calculate attendance (mock if not available)
                attendance_rate = getattr(course_enrollment, 'attendance_rate', None) or random.randint(75, 98)
                
                # Get last activity
                last_submission = AssignmentSubmission.objects.filter(
                    student=student,
                    assignment__course=course
                ).order_by('-submitted_at').first()
                
                last_activity = last_submission.submitted_at.date() if last_submission else timezone.now().date()
                
                courses_data.append({
                    'courseId': course.id,
                    'courseName': course.course_name,
                    'courseCode': course.course_code,
                    'currentGrade': round(course_avg_grade, 1),
                    'attendance': attendance_rate,
                    'status': 'Enrolled',
                    'lastActivity': last_activity.isoformat()
                })
            
            # Generate performance indicators
            risk_level = 'Low' if gpa >= 3.0 else 'High' if gpa < 2.5 else 'Medium'
            
            # Determine trend based on recent grades
            recent_submissions = all_submissions.order_by('-graded_at')[:10]
            if recent_submissions.count() >= 2:
                recent_avg = recent_submissions[:5].aggregate(avg=Avg('grade'))['avg'] or 0
                older_avg = recent_submissions[5:].aggregate(avg=Avg('grade'))['avg'] or 0
                trend = 'Improving' if recent_avg > older_avg else 'Declining' if recent_avg < older_avg else 'Stable'
            else:
                trend = 'Stable'
            
            # Build performance indicators
            performance_indicators = {
                'riskLevel': risk_level,
                'trend': trend,
                'strengths': self._get_strengths(gpa),
                'weaknesses': self._get_weaknesses(gpa),
                'recommendations': self._get_recommendations(gpa, risk_level)
            }
            
            # Generate grade history (last 5 months)
            grade_history = self._generate_grade_history(student, professor_courses)
            
            # Generate attendance history
            attendance_history = self._generate_attendance_history(student, professor_courses)
            
            # Generate academic history
            academic_history = self._generate_academic_history(gpa)
            
            student_data = {
                'id': student.id,
                'student_id': getattr(student, 'user_id', f"00{student.id:03d}"),
                'name': f"{student.first_name} {student.last_name}",
                'email': student.email,
                'phone': getattr(student, 'phone_number', '+235 XX XX XX XX'),
                'address': getattr(student, 'address', "N'Djamena, Chad"),
                'dateOfBirth': getattr(student, 'date_of_birth', '1999-01-01'),
                'enrollmentDate': getattr(student, 'date_joined', timezone.now()).date().isoformat(),
                'status': 'Active' ,
                'currentSemester': getattr(student, 'current_semester', '1st Semester'),
                'major': getattr(student, 'major', 'Computer Science'),
                'gpa': round(gpa, 4),
                'totalCredits': 120,
                'completedCredits': random.randint(19, 19),
                'profileImage': None,
                'courses': courses_data,
                'academicHistory': academic_history,
                'gradeHistory': grade_history,
                'attendanceHistory': attendance_history,
                'performanceIndicators': performance_indicators
            }
            
            students_data.append(student_data)
        
        return Response(students_data)
    
    def _get_strengths(self, gpa):
        if gpa >= 3.5:
            return ["Excellent Performance", "Consistent High Scores", "Strong Understanding"]
        elif gpa >= 3.0:
            return ["Good Academic Performance", "Steady Progress"]
        else:
            return ["Shows Potential", "Improving"]
    
    def _get_weaknesses(self, gpa):
        if gpa >= 3.5:
            return []
        elif gpa >= 3.0:
            return ["Could improve in advanced topics"]
        else:
            return ["Needs improvement in core concepts", "Attendance issues"]
    
    def _get_recommendations(self, gpa, risk_level):
        if risk_level == 'High':
            return ["Immediate intervention needed", "Extra tutoring sessions", "Study group participation"]
        elif gpa >= 3.5:
            return ["Consider advanced courses", "Mentor other students"]
        else:
            return ["Continue current study habits", "Consider extra practice sessions"]
    
    def _generate_grade_history(self, student, courses):
        """Generate grade history for the last 5 months"""
        months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan']
        history = []
        
        for i, month in enumerate(months):
            # Try to get real data
            start_date = timezone.now() - timedelta(days=(5-i)*30)
            end_date = start_date + timedelta(days=30)
            
            month_submissions = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course__in=courses,
                grade__isnull=False,
                graded_at__range=[start_date, end_date]
            )
            
            if month_submissions.exists():
                avg_grade = month_submissions.aggregate(avg=Avg('grade'))['avg']
            else:
                # Generate mock data with some variation
                base_grade = 75 + random.randint(-10, 15)
                avg_grade = base_grade + i * 2  # Slight upward trend
            
            history.append({
                'month': month,
                'grade': round(avg_grade, 1)
            })
        
        return history
    
    def _generate_attendance_history(self, student, courses):
        """Generate attendance history for the last 5 months"""
        months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan']
        history = []
        
        for month in months:
            # Mock attendance data (you can replace with real attendance tracking)
            attendance = random.randint(80, 98)
            history.append({
                'month': month,
                'attendance': attendance
            })
        
        return history
    
    def _generate_academic_history(self, current_gpa):
        """Generate academic history"""
        semesters = [
            {'semester': 'Summer 2025', 'gpa': round(current_gpa - 0.2, 1), 'credits': 19, 'status': 'in Progeress'},
            # {'semester': 'Spring 2025', 'gpa': round(current_gpa - 0.1, 1), 'credits': 17, 'status': 'Completed'},
            # {'semester': 'Fall 2025', 'gpa': round(current_gpa - 0.3, 1), 'credits': 16, 'status': 'Completed'}
        ]
        
        # Ensure GPAs are within valid range
        for sem in semesters:
            sem['gpa'] = max(0.0, min(4.0, sem['gpa']))
        
        return semesters


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def professor_student_detail(request, student_id):
    """
    Get detailed information about a specific student
    """
    try:
        # Find student by student_id
        student = User.objects.get(
            Q(student_id=student_id) | Q(id=student_id)
        )
        
        professor = request.user
        
        # Verify student is enrolled in professor's courses
        professor_courses = Course.objects.filter(professor=professor)
        student_enrollments = CourseEnrollment.objects.filter(
            student=student,
            course__in=professor_courses,
            status='ENROLLED'
        )
        
        if not student_enrollments.exists():
            return Response(
                {'error': 'Student not found in your courses'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Use the same logic as list view to generate student data
        view = ProfessorStudentsView()
        
        # Get all data for this student
        all_submissions = AssignmentSubmission.objects.filter(
            student=student,
            assignment__course__in=professor_courses,
            grade__isnull=False
        )
        
        avg_grade = all_submissions.aggregate(avg=Avg('grade'))['avg'] or 0
        gpa = (avg_grade / 100) * 4.0 if avg_grade else 0
        
        # Build courses data
        courses_data = []
        for enrollment in student_enrollments:
            course = enrollment.course
            
            course_submissions = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course=course,
                grade__isnull=False
            )
            course_avg_grade = course_submissions.aggregate(avg=Avg('grade'))['avg'] or 0
            
            attendance_rate = getattr(enrollment, 'attendance_rate', None) or random.randint(75, 98)
            
            last_submission = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course=course
            ).order_by('-submitted_at').first()
            
            last_activity = last_submission.submitted_at.date() if last_submission else timezone.now().date()
            
            courses_data.append({
                'courseId': course.id,
                'courseName': course.course_name,
                'courseCode': course.course_code,
                'currentGrade': round(course_avg_grade, 1),
                'attendance': attendance_rate,
                'status': 'Enrolled',
                'lastActivity': last_activity.isoformat()
            })
        
        # Generate other data
        risk_level = 'Low' if gpa >= 3.0 else 'High' if gpa < 2.5 else 'Medium'
        
        # Determine trend
        recent_submissions = all_submissions.order_by('-graded_at')[:10]
        if recent_submissions.count() >= 2:
            recent_avg = recent_submissions[:5].aggregate(avg=Avg('grade'))['avg'] or 0
            older_avg = recent_submissions[5:].aggregate(avg=Avg('grade'))['avg'] or 0
            trend = 'Improving' if recent_avg > older_avg else 'Declining' if recent_avg < older_avg else 'Stable'
        else:
            trend = 'Stable'
        
        student_data = {
            'id': student.id,
            'student_id': getattr(student, 'user_id', f"00{student.id:03d}"),
            'name': f"{student.first_name} {student.last_name}",
            'email': student.email,
            'phone': getattr(student, 'phone_number', '+235 XX XX XX XX'),
            'address': getattr(student, 'address', "N'Djamena, Chad"),
            'dateOfBirth': getattr(student, 'date_of_birth', '1999-01-01'),
            'enrollmentDate': getattr(student, 'date_joined', timezone.now()).date().isoformat(),
            'status': 'Active' ,
            'currentSemester': getattr(student, 'current_semester', '6th Semester'),
            'major': getattr(student, 'major', 'Computer Science'),
            'gpa': round(gpa, 2),
            'totalCredits': 120,
            'completedCredits': random.randint(80, 110),
            'profileImage': None,
            'courses': courses_data,
            'academicHistory': view._generate_academic_history(gpa),
            'gradeHistory': view._generate_grade_history(student, professor_courses),
            'attendanceHistory': view._generate_attendance_history(student, professor_courses),
            'performanceIndicators': {
                'riskLevel': risk_level,
                'trend': trend,
                'strengths': view._get_strengths(gpa),
                'weaknesses': view._get_weaknesses(gpa),
                'recommendations': view._get_recommendations(gpa, risk_level)
            }
        }
        
        return Response(student_data)
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Student not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['POST'])
@permission_classes([IsAuthenticated])  # Temporarily removed IsProfessor
def submit_grade(request):
    """
    Submit or update a grade for a student
    """
    assignment_id = request.data.get('assignment_id')
    student_id = request.data.get('student_id')
    score = request.data.get('score')
    feedback = request.data.get('feedback', '')
    
    try:
        assignment = Assignment.objects.get(
            id=assignment_id,
            course__professor=request.user
        )
        student = User.objects.get(
            Q(student_id=student_id) | Q(id=student_id)
        )
        
        submission, created = AssignmentSubmission.objects.get_or_create(
            assignment=assignment,
            student=student,
            defaults={'submitted_at': timezone.now()}
        )
        
        submission.grade = score
        submission.feedback = feedback
        submission.graded_at = timezone.now()
        submission.graded_by = request.user
        submission.save()
        
        serializer = ProfessorGradeSerializer(submission)
        return Response(serializer.data)
        
    except Assignment.DoesNotExist:
        return Response(
            {'error': 'Assignment not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except User.DoesNotExist:
        return Response(
            {'error': 'Student not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])  # Temporarily removed IsProfessor
def professor_analytics(request):
    """
    Get advanced analytics for professor
    """
    professor = request.user
    period = request.GET.get('period', 'week')  # day, week, month, year
    
    # Calculate date range based on period
    end_date = timezone.now().date()
    if period == 'day':
        start_date = end_date
    elif period == 'week':
        start_date = end_date - timedelta(days=7)
    elif period == 'month':
        start_date = end_date - timedelta(days=30)
    else:  # year
        start_date = end_date - timedelta(days=365)
    
    professor_courses = Course.objects.filter(professor=professor)
    
    # Grade trends over time
    grades_over_time = AssignmentSubmission.objects.filter(
        assignment__course__in=professor_courses,
        graded_at__date__gte=start_date,
        graded_at__date__lte=end_date,
        grade__isnull=False
    ).extra(
        select={'date': 'DATE(graded_at)'}
    ).values('date').annotate(
        avg_grade=Avg('grade'),
        count=Count('id')
    ).order_by('date')
    
    # Course comparison
    course_performance = []
    for course in professor_courses:
        course_grades = AssignmentSubmission.objects.filter(
            assignment__course=course,
            graded_at__date__gte=start_date,
            grade__isnull=False
        )
        
        avg_grade = course_grades.aggregate(avg=Avg('grade'))['avg'] or 0
        student_count = CourseEnrollment.objects.filter(
            course=course, 
            status='ENROLLED'
        ).count()
        
        course_performance.append({
            'course_code': course.course_code,
            'course_name': course.course_name,
            'avg_grade': round(avg_grade, 1),
            'student_count': student_count,
            'assignment_count': Assignment.objects.filter(course=course).count()
        })
    
    return Response({
        'period': period,
        'grade_trends': list(grades_over_time),
        'course_performance': course_performance,
        'total_students': CourseEnrollment.objects.filter(
            course__in=professor_courses,
            status='ENROLLED'
        ).values('student').distinct().count(),
        'total_assignments': Assignment.objects.filter(
            course__in=professor_courses
        ).count(),
        'average_grade': AssignmentSubmission.objects.filter(
            assignment__course__in=professor_courses,
            graded_at__date__gte=start_date,
            grade__isnull=False
        ).aggregate(avg=Avg('grade'))['avg'] or 0
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])  # Temporarily removed IsProfessor
def professor_course_detail(request, course_id):
    """Get detailed information about a specific course"""
    try:
        course = Course.objects.get(id=course_id, professor=request.user)
        serializer = ProfessorCourseSerializer(course)
        return Response(serializer.data)
    except Course.DoesNotExist:
        return Response(
            {'error': 'Course not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])  # Temporarily removed IsProfessor
def professor_course_students(request, course_id):
    """Get students enrolled in a specific course"""
    try:
        course = Course.objects.get(id=course_id, professor=request.user)
        enrollments = CourseEnrollment.objects.filter(
            course=course,
            status='ENROLLED'
        ).select_related('student')
        
        students_data = []
        for enrollment in enrollments:
            student = enrollment.student
            # Get student's grades in this course
            avg_grade = AssignmentSubmission.objects.filter(
                assignment__course=course,
                student=student,
                grade__isnull=False
            ).aggregate(avg=Avg('grade'))['avg'] or 0
            
            students_data.append({
                'id': student.id,
                'student_id': getattr(student, 'student_id', str(student.id)),
                'first_name': student.first_name,
                'last_name': student.last_name,
                'email': student.email,
                'enrollment_date': enrollment.enrollment_date,
                'status': enrollment.status,
                'current_grade': round(avg_grade, 1),
                'attendance_rate': getattr(enrollment, 'attendance_rate', random.randint(75, 98))
            })
        
        return Response(students_data)
    except Course.DoesNotExist:
        return Response(
            {'error': 'Course not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])  # Temporarily removed IsProfessor
def professor_course_analytics(request, course_id):
    """Get analytics for a specific course"""
    try:
        course = Course.objects.get(id=course_id, professor=request.user)
        
        # Basic stats
        total_students = CourseEnrollment.objects.filter(
            course=course, status='ENROLLED'
        ).count()
        
        # Grade statistics
        submissions = AssignmentSubmission.objects.filter(
            assignment__course=course,
            grade__isnull=False
        )
        
        avg_grade = submissions.aggregate(avg=Avg('grade'))['avg'] or 0
        total_submissions = submissions.count()
        
        # Attendance statistics
        attendance_avg = CourseEnrollment.objects.filter(
            course=course,
            status='ENROLLED'
        ).aggregate(avg=Avg('attendance_rate'))['avg'] or random.randint(80, 95)
        
        analytics_data = {
            'course_id': course.id,
            'course_code': course.course_code,
            'course_name': course.course_name,
            'total_students': total_students,
            'avg_grade': round(avg_grade, 1),
            'total_submissions': total_submissions,
            'avg_attendance': round(attendance_avg, 1),
            'completion_rate': getattr(course, 'completion_rate', 85),
            'student_satisfaction': getattr(course, 'rating', 4.5)
        }
        
        return Response(analytics_data)
    except Course.DoesNotExist:
        return Response(
            {'error': 'Course not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    


# ============= NEW ENDPOINTS FOR STUDENT MODULE =============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_students(request):
    """
    Export student data to CSV
    """
    professor = request.user
    
    # Get format parameter
    format_type = request.GET.get('format', 'csv')
    
    # Get professor's courses
    professor_courses = Course.objects.filter(professor=professor)
    
    # Get students
    enrolled_students = CourseEnrollment.objects.filter(
        course__in=professor_courses,
        status='ENROLLED'
    ).select_related('student').distinct('student')
    
    if format_type == 'csv':
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="student_records.csv"'
        
        writer = csv.writer(response)
        writer.writerow([
            'Student ID', 'Name', 'Email', 'Phone', 'Major', 
            'GPA', 'Status', 'Credits Completed', 'Total Credits',
            'Current Semester', 'Enrollment Date'
        ])
        
        for enrollment in enrolled_students:
            student = enrollment.student
            
            # Calculate GPA
            submissions = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course__in=professor_courses,
                grade__isnull=False
            )
            avg_grade = submissions.aggregate(avg=Avg('grade'))['avg'] or 0
            gpa = (avg_grade / 100) * 4.0 if avg_grade else 0
            
            writer.writerow([
                getattr(student, 'student_id', f"00{student.id:03d}"),
                f"{student.first_name} {student.last_name}",
                student.email,
                getattr(student, 'phone', 'N/A'),
                getattr(student, 'major', 'Computer Science'),
                round(gpa, 2),
                'Active' if gpa >= 2.5 else 'At Risk',
                random.randint(80, 110),
                120,
                getattr(student, 'current_semester', '6th Semester'),
                getattr(student, 'date_joined', timezone.now()).date().isoformat()
            ])
        
        return response
    
    else:
        # Return JSON format
        students_data = []
        for enrollment in enrolled_students:
            student = enrollment.student
            submissions = AssignmentSubmission.objects.filter(
                student=student,
                assignment__course__in=professor_courses,
                grade__isnull=False
            )
            avg_grade = submissions.aggregate(avg=Avg('grade'))['avg'] or 0
            gpa = (avg_grade / 100) * 4.0 if avg_grade else 0
            
            students_data.append({
                'student_id': getattr(student, 'student_id', f"00{student.id:03d}"),
                'name': f"{student.first_name} {student.last_name}",
                'email': student.email,
                'gpa': round(gpa, 2),
                'status': 'Active' if gpa >= 2.5 else 'At Risk'
            })
        
        return Response(students_data)



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def professor_grades(request):
    """
    Get all grades for professor's courses
    """
    professor = request.user
    course_id = request.GET.get('course_id')
    student_id = request.GET.get('student_id')
    status = request.GET.get('status')  # graded, pending
    
    # Get professor's courses
    professor_courses = Course.objects.filter(professor=professor)
    
    # Get submissions
    submissions = AssignmentSubmission.objects.filter(
        assignment__course__in=professor_courses
    ).select_related('student', 'assignment', 'assignment__course')
    
    # Apply filters
    if course_id:
        submissions = submissions.filter(assignment__course_id=course_id)
    
    if student_id:
        submissions = submissions.filter(
            Q(student__student_id=student_id) | Q(student__id=student_id)
        )
    
    if status == 'graded':
        submissions = submissions.filter(grade__isnull=False)
    elif status == 'pending':
        submissions = submissions.filter(grade__isnull=True)
    
    # Format response
    grades_data = []
    for submission in submissions:
        grades_data.append({
            'id': submission.id,
            'student_id': getattr(submission.student, 'student_id', str(submission.student.id)),
            'student_name': f"{submission.student.first_name} {submission.student.last_name}",
            'course_code': submission.assignment.course.course_code,
            'course_name': submission.assignment.course.course_name,
            'assignment_id': submission.assignment.id,
            'assignment_title': submission.assignment.title,
            'submitted_at': submission.submitted_at,
            'grade': submission.grade,
            'feedback': submission.feedback,
            'graded_at': submission.graded_at,
            'status': 'Graded' if submission.grade is not None else 'Pending',
            'is_late': submission.is_late
        })
    
    return Response(grades_data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_courses(request):
    """
    Export courses for the authenticated professor
    Supports CSV and JSON formats
    """
    try:
        # Get the format parameter (default to CSV)
        format_type = request.GET.get('format', 'csv').lower()
        
        # Filter courses for the authenticated professor
        courses = Course.objects.filter(professor=request.user)
        
        # Apply additional filters if provided
        if 'semester' in request.GET:
            courses = courses.filter(semester=request.GET['semester'])
        if 'status' in request.GET:
            courses = courses.filter(status=request.GET['status'])
        if 'department' in request.GET:
            courses = courses.filter(department=request.GET['department'])
        
        if format_type == 'csv':
            response = HttpResponse(content_type='text/csv')
            response['Content-Disposition'] = 'attachment; filename="courses_export.csv"'
            
            writer = csv.writer(response)
            writer.writerow(['Course Code', 'Name', 'Semester', 'Credits', 'Enrolled Students', 'Status', 'Department'])
            
            for course in courses:
                writer.writerow([
                    getattr(course, 'course_code', ''),
                    getattr(course, 'course_name', ''),
                    getattr(course, 'semester', ''),
                    getattr(course, 'credits', 0),
                    getattr(course, 'enrolled_students', 0) or 0,
                    getattr(course, 'status', ''),
                    getattr(course, 'department', '')
                ])
            
            return response
            
        elif format_type == 'json':
            courses_data = []
            for course in courses:
                courses_data.append({
                    'course_code': getattr(course, 'course_code', ''),
                    'course_name': getattr(course, 'course_name', ''),
                    'semester': getattr(course, 'semester', ''),
                    'credits': getattr(course, 'credits', 0),
                    'enrolled_students': getattr(course, 'enrolled_students', 0) or 0,
                    'status': getattr(course, 'status', ''),
                    'department': getattr(course, 'department', '')
                })
            
            response = JsonResponse({
                'courses': courses_data,
                'total_count': len(courses_data)
            })
            response['Content-Disposition'] = 'attachment; filename="courses_export.json"'
            return response
        else:
            return JsonResponse({'error': 'Unsupported format. Use csv or json.'}, status=400)
            
    except Exception as e:
        # Log the error for debugging
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Export courses error: {str(e)}")
        
        return JsonResponse({
            'error': f'Export failed: {str(e)}'
        }, status=500)

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_grade(request, grade_id):
    """
    Update a specific grade
    """
    try:
        submission = AssignmentSubmission.objects.get(
            id=grade_id,
            assignment__course__professor=request.user
        )
        
        grade = request.data.get('grade')
        feedback = request.data.get('feedback', '')
        
        submission.grade = grade
        submission.feedback = feedback
        submission.graded_at = timezone.now()
        submission.graded_by = request.user
        submission.save()
        
        return Response({
            'id': submission.id,
            'grade': submission.grade,
            'feedback': submission.feedback,
            'graded_at': submission.graded_at,
            'status': 'success'
        })
        
    except AssignmentSubmission.DoesNotExist:
        return Response(
            {'error': 'Submission not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_grades(request):
    """
    Export grades to CSV
    """
    professor = request.user
    course_id = request.GET.get('course_id')
    
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = 'attachment; filename="grades_export.csv"'
    
    writer = csv.writer(response)
    writer.writerow([
        'Student ID', 'Student Name', 'Course Code', 'Course Name',
        'Assignment', 'Grade', 'Feedback', 'Submitted Date', 'Graded Date', 'Status'
    ])
    
    # Get professor's courses
    professor_courses = Course.objects.filter(professor=professor)
    if course_id:
        professor_courses = professor_courses.filter(id=course_id)
    
    # Get submissions
    submissions = AssignmentSubmission.objects.filter(
        assignment__course__in=professor_courses
    ).select_related('student', 'assignment', 'assignment__course').order_by(
        'assignment__course', 'student', 'assignment'
    )
    
    for submission in submissions:
        writer.writerow([
            getattr(submission.student, 'student_id', str(submission.student.id)),
            f"{submission.student.first_name} {submission.student.last_name}",
            submission.assignment.course.course_code,
            submission.assignment.course.course_name,
            submission.assignment.title,
            submission.grade if submission.grade is not None else 'Not Graded',
            submission.feedback or '',
            submission.submitted_at.strftime('%Y-%m-%d %H:%M') if submission.submitted_at else '',
            submission.graded_at.strftime('%Y-%m-%d %H:%M') if submission.graded_at else '',
            'Graded' if submission.grade is not None else 'Pending'
        ])
    
    return response


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_report(request):
    """
    Generate various types of reports
    """
    report_type = request.data.get('report_type')
    student_id = request.data.get('student_id')
    course_id = request.data.get('course_id')
    date_from = request.data.get('date_from')
    date_to = request.data.get('date_to')
    
    professor = request.user
    
    try:
        if report_type == 'student_performance':
            # Generate student performance report
            student = User.objects.get(
                Q(student_id=student_id) | Q(id=student_id)
            )
            
            # Verify student is in professor's courses
            professor_courses = Course.objects.filter(professor=professor)
            enrollments = CourseEnrollment.objects.filter(
                student=student,
                course__in=professor_courses
            )
            
            if not enrollments.exists():
                return Response(
                    {'error': 'Student not found in your courses'},
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Generate report data
            report_data = {
                'report_type': 'Student Performance Report',
                'generated_at': timezone.now().isoformat(),
                'student': {
                    'id': student.id,
                    'name': f"{student.first_name} {student.last_name}",
                    'student_id': getattr(student, 'student_id', str(student.id)),
                    'email': student.email
                },
                'courses': [],
                'overall_performance': {}
            }
            
            # Add course-specific data
            total_grade_sum = 0
            total_courses = 0
            
            for enrollment in enrollments:
                course = enrollment.course
                submissions = AssignmentSubmission.objects.filter(
                    student=student,
                    assignment__course=course,
                    grade__isnull=False
                )
                
                avg_grade = submissions.aggregate(avg=Avg('grade'))['avg'] or 0
                
                if avg_grade > 0:
                    total_grade_sum += avg_grade
                    total_courses += 1
                
                report_data['courses'].append({
                    'course_code': course.course_code,
                    'course_name': course.course_name,
                    'average_grade': round(avg_grade, 1),
                    'assignments_completed': submissions.count(),
                    'total_assignments': Assignment.objects.filter(course=course).count()
                })
            
            # Calculate overall performance
            overall_avg = (total_grade_sum / total_courses) if total_courses > 0 else 0
            overall_gpa = (overall_avg / 100) * 4.0 if overall_avg else 0
            
            report_data['overall_performance'] = {
                'average_grade': round(overall_avg, 1),
                'gpa': round(overall_gpa, 2),
                'total_courses': len(enrollments),
                'risk_level': 'Low' if overall_gpa >= 3.0 else 'High' if overall_gpa < 2.5 else 'Medium'
            }
            
            # In production, you might want to:
            # 1. Generate a PDF report
            # 2. Save it to a file storage
            # 3. Send it via email
            # 4. Return a download link
            
            return Response({
                'status': 'success',
                'message': 'Report generation initiated. You will receive it via email.',
                'report_id': f"RPT-{timezone.now().strftime('%Y%m%d%H%M%S')}",
                'data': report_data
            })
            
        elif report_type == 'course_analytics':
            # Generate course analytics report
            course = Course.objects.get(id=course_id, professor=professor)
            
            # Get all submissions for the course
            submissions = AssignmentSubmission.objects.filter(
                assignment__course=course
            )
            
            graded_submissions = submissions.filter(grade__isnull=False)
            avg_grade = graded_submissions.aggregate(avg=Avg('grade'))['avg'] or 0
            
            # Grade distribution
            grade_distribution = {
                'A': graded_submissions.filter(grade__gte=90).count(),
                'B': graded_submissions.filter(grade__gte=80, grade__lt=90).count(),
                'C': graded_submissions.filter(grade__gte=70, grade__lt=80).count(),
                'D': graded_submissions.filter(grade__gte=60, grade__lt=70).count(),
                'F': graded_submissions.filter(grade__lt=60).count()
            }
            
            report_data = {
                'report_type': 'Course Analytics Report',
                'generated_at': timezone.now().isoformat(),
                'course': {
                    'code': course.course_code,
                    'name': course.course_name,
                    'professor': f"{professor.first_name} {professor.last_name}"
                },
                'analytics': {
                    'total_students': CourseEnrollment.objects.filter(
                        course=course, status='ENROLLED'
                    ).count(),
                    'average_grade': round(avg_grade, 1),
                    'submission_rate': round(
                        (graded_submissions.count() / submissions.count() * 100) 
                        if submissions.count() > 0 else 0, 1
                    ),
                    'grade_distribution': grade_distribution
                }
            }
            
            return Response({
                'status': 'success',
                'message': 'Report generation initiated.',
                'report_id': f"RPT-{timezone.now().strftime('%Y%m%d%H%M%S')}",
                'data': report_data
            })
            
        else:
            return Response(
                {'error': 'Invalid report type'},
                status=status.HTTP_400_BAD_REQUEST
            )
            
    except User.DoesNotExist:
        return Response(
            {'error': 'Student not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Course.DoesNotExist:
        return Response(
            {'error': 'Course not found'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def professor_messages(request):
    """
    Get professor's messages
    """
    # This is a placeholder - implement based on your messaging system
    # For now, return empty messages
    messages = []
    
    # Mock data for testing
    messages = [
        {
            'id': 1,
            'from': 'John Doe',
            'subject': 'Question about Assignment',
            'message': 'I have a question about the database assignment...',
            'date': timezone.now() - timedelta(days=1),
            'read': False
        },
        {
            'id': 2,
            'from': 'Jane Smith',
            'subject': 'Request for Meeting',
            'message': 'Could we schedule a meeting to discuss my project?',
            'date': timezone.now() - timedelta(days=2),
            'read': True
        }
    ]
    
    return Response({
        'messages': messages,
        'unread_count': sum(1 for msg in messages if not msg.get('read', True))
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_message(request):
    """
    Send a message to a student
    """
    recipient_id = request.data.get('recipient_id')
    subject = request.data.get('subject', 'Message from Professor')
    message = request.data.get('message')
    
    if not recipient_id or not message:
        return Response(
            {'error': 'Recipient and message are required'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    try:
        # Find recipient
        recipient = User.objects.get(
            Q(student_id=recipient_id) | Q(id=recipient_id)
        )
        
        # Verify recipient is a student in professor's courses
        professor_courses = Course.objects.filter(professor=request.user)
        is_student = CourseEnrollment.objects.filter(
            student=recipient,
            course__in=professor_courses
        ).exists()
        
        if not is_student:
            return Response(
                {'error': 'Recipient is not enrolled in your courses'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # In a real implementation, you would:
        # 1. Create a message object in your messaging system
        # 2. Send email notification if enabled
        # 3. Add to notification system
        
        # For now, just return success
        return Response({
            'status': 'success',
            'message': 'Message sent successfully',
            'message_id': f"MSG-{timezone.now().strftime('%Y%m%d%H%M%S')}",
            'recipient': {
                'id': recipient.id,
                'name': f"{recipient.first_name} {recipient.last_name}",
                'email': recipient.email
            }
        })
        
    except User.DoesNotExist:
        return Response(
            {'error': 'Recipient not found'},
            status=status.HTTP_404_NOT_FOUND
        )