from rest_framework import serializers
from django.db.models import Avg, Count
from .models import Course, CourseSchedule, CourseEnrollment
from apps.accounts.serializers import UserSerializer


class CourseScheduleSerializer(serializers.ModelSerializer):
    """Serializer for course schedules"""
    day_display = serializers.CharField(source='get_day_display', read_only=True)
    
    class Meta:
        model = CourseSchedule
        fields = ['id', 'day', 'day_display', 'start_time', 'end_time', 'room']


class CourseListSerializer(serializers.ModelSerializer):
    """Serializer for course listing"""
    professor_name = serializers.CharField(source='professor.get_full_name', read_only=True)
    available_seats = serializers.ReadOnlyField()
    enrollment_percentage = serializers.ReadOnlyField()
    total_revenue = serializers.ReadOnlyField()
    schedules = CourseScheduleSerializer(many=True, read_only=True)
    
    class Meta:
        model = Course
        fields = [
            'id', 'course_id', 'course_code', 'course_name', 'department',
            'professor', 'professor_name', 'credits', 'max_students',
            'enrolled_students', 'available_seats', 'enrollment_percentage',
            'status', 'start_date', 'end_date', 'tuition_fee', 'total_revenue',
            'rating', 'completion_rate', 'schedules', 'is_online'
        ]


class CourseDetailSerializer(serializers.ModelSerializer):
    """Detailed course serializer"""
    professor_details = UserSerializer(source='professor', read_only=True)
    schedules = CourseScheduleSerializer(many=True, read_only=True)
    prerequisites_details = serializers.SerializerMethodField()
    statistics = serializers.SerializerMethodField()
    
    class Meta:
        model = Course
        fields = '__all__'
        read_only_fields = ['course_id', 'enrolled_students', 'created_at', 'updated_at']
    
    def get_prerequisites_details(self, obj):
        return CourseListSerializer(obj.prerequisites.all(), many=True).data
    
    def get_statistics(self, obj):
        enrollments = obj.enrollments.all()
        return {
            'total_enrolled': enrollments.count(),
            'active_students': enrollments.filter(status='ENROLLED').count(),
            'completed_students': enrollments.filter(status='COMPLETED').count(),
            'dropped_students': enrollments.filter(status='DROPPED').count(),
            'average_attendance': enrollments.aggregate(avg=Avg('attendance_rate'))['avg'] or 0,
            'grade_distribution': self._get_grade_distribution(enrollments)
        }
    
    def _get_grade_distribution(self, enrollments):
        grades = enrollments.exclude(overall_grade__isnull=True).values_list('overall_grade', flat=True)
        distribution = {
            'A': len([g for g in grades if g >= 90]),
            'B': len([g for g in grades if 80 <= g < 90]),
            'C': len([g for g in grades if 70 <= g < 80]),
            'D': len([g for g in grades if 60 <= g < 70]),
            'F': len([g for g in grades if g < 60]),
        }
        return distribution


class CourseCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating courses"""
    schedules = CourseScheduleSerializer(many=True, required=False)
    
    class Meta:
        model = Course
        fields = [
            'course_code', 'course_name', 'description', 'department',
            'credits', 'professor', 'max_students', 'semester',
            'academic_year', 'start_date', 'end_date', 'tuition_fee',
            'is_online', 'prerequisites', 'schedules'
        ]
    
    def validate(self, data):
        if data['end_date'] <= data['start_date']:
            raise serializers.ValidationError("End date must be after start date")
        return data
    
    def create(self, validated_data):
        schedules_data = validated_data.pop('schedules', [])
        prerequisites = validated_data.pop('prerequisites', [])
        
        # Set created_by from request context
        validated_data['created_by'] = self.context['request'].user
        
        course = Course.objects.create(**validated_data)
        
        # Add prerequisites
        if prerequisites:
            course.prerequisites.set(prerequisites)
        
        # Create schedules
        for schedule_data in schedules_data:
            CourseSchedule.objects.create(course=course, **schedule_data)
        
        return course


class CourseUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating courses"""
    schedules = CourseScheduleSerializer(many=True, required=False)
    
    class Meta:
        model = Course
        fields = [
            'course_name', 'description', 'department', 'credits',
            'professor', 'max_students', 'start_date', 'end_date',
            'tuition_fee', 'status', 'is_online', 'prerequisites', 'schedules'
        ]
    
    def update(self, instance, validated_data):
        schedules_data = validated_data.pop('schedules', None)
        prerequisites = validated_data.pop('prerequisites', None)
        
        # Update course fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update prerequisites if provided
        if prerequisites is not None:
            instance.prerequisites.set(prerequisites)
        
        # Update schedules if provided
        if schedules_data is not None:
            # Remove existing schedules
            instance.schedules.all().delete()
            # Create new schedules
            for schedule_data in schedules_data:
                CourseSchedule.objects.create(course=instance, **schedule_data)
        
        return instance


class CourseDuplicateSerializer(serializers.Serializer):
    """Serializer for duplicating courses"""
    new_course_code = serializers.CharField(max_length=20)
    new_course_name = serializers.CharField(max_length=200)
    copy_schedules = serializers.BooleanField(default=True)
    copy_prerequisites = serializers.BooleanField(default=True)


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    """Serializer for course enrollments"""
    student_details = UserSerializer(source='student', read_only=True)
    course_details = CourseListSerializer(source='course', read_only=True)
    
    class Meta:
        model = CourseEnrollment
        fields = '__all__'


class CourseStatisticsSerializer(serializers.Serializer):
    """Serializer for course statistics"""
    total_courses = serializers.IntegerField()
    active_courses = serializers.IntegerField()
    total_students = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)
    average_rating = serializers.FloatField()
    courses_by_department = serializers.DictField()
    enrollment_trends = serializers.ListField()
    popular_courses = serializers.ListField()


class BulkEnrollmentSerializer(serializers.Serializer):
    """Serializer for bulk enrollment"""
    course_id = serializers.IntegerField()
    student_ids = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=False
    )
