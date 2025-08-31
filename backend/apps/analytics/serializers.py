from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.conf import settings
from django.db.models import Q
from django.contrib.auth.password_validation import validate_password
import random
import string

from .models import (
    SystemMetrics,
    PredictionModel,
    StudentRiskAssessment,
    DepartmentAnalytics,
    AIModelPerformance,
    LearningPattern,
    AIRecommendation
)
from apps.accounts.serializers import UserSerializer

User = get_user_model()


# --------------------------------------------
# System Metrics & Analytics
# --------------------------------------------

class SystemMetricsSerializer(serializers.ModelSerializer):
    growth_rates = serializers.SerializerMethodField()

    class Meta:
        model = SystemMetrics
        fields = '__all__'

    def get_growth_rates(self, obj):
        try:
            previous = SystemMetrics.objects.filter(date__lt=obj.date).first()
            if previous:
                return {
                    'students': ((obj.total_students - previous.total_students) / previous.total_students * 100) if previous.total_students > 0 else 0,
                    'revenue': ((obj.total_revenue - previous.total_revenue) / previous.total_revenue * 100) if previous.total_revenue > 0 else 0,
                    'enrollments': ((obj.new_enrollments - previous.new_enrollments) / previous.new_enrollments * 100) if previous.new_enrollments > 0 else 0,
                }
        except:
            pass
        return {'students': 0, 'revenue': 0, 'enrollments': 0}


class PredictionModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = PredictionModel
        fields = '__all__'


class StudentRiskAssessmentSerializer(serializers.ModelSerializer):
    student_details = UserSerializer(source='student', read_only=True)
    trend = serializers.SerializerMethodField()

    class Meta:
        model = StudentRiskAssessment
        fields = '__all__'

    def get_trend(self, obj):
        if obj.predicted_gpa > obj.current_gpa:
            return 'improving'
        elif obj.predicted_gpa < obj.current_gpa:
            return 'declining'
        return 'stable'


class DepartmentAnalyticsSerializer(serializers.ModelSerializer):
    performance_score = serializers.SerializerMethodField()

    class Meta:
        model = DepartmentAnalytics
        fields = '__all__'

    def get_performance_score(self, obj):
        return (obj.avg_gpa * 25 + obj.completion_rate + obj.satisfaction_rate) / 3


# --------------------------------------------
# Dashboard Combined Statistics
# --------------------------------------------

class DashboardStatsSerializer(serializers.Serializer):
    total_students = serializers.IntegerField()
    total_professors = serializers.IntegerField()
    total_courses = serializers.IntegerField()
    total_revenue = serializers.DecimalField(max_digits=12, decimal_places=2)

    student_growth = serializers.FloatField()
    revenue_growth = serializers.FloatField()
    course_completion_rate = serializers.FloatField()
    satisfaction_rate = serializers.FloatField()

    enrollment_prediction = serializers.DictField()
    revenue_breakdown = serializers.ListField()
    at_risk_students = serializers.ListField()
    recent_activities = serializers.ListField()


# --------------------------------------------
# User Serializers
# --------------------------------------------

class UserListSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    last_login_formatted = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            'user_id', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'department', 'is_active', 'is_verified',
            'date_joined', 'last_login', 'last_login_formatted',
            'phone_number', 'gpa', 'credits_earned', 'courses_teaching'
        ]

    def get_full_name(self, obj):
        return obj.get_full_name()

    def get_last_login_formatted(self, obj):
        return obj.last_login.strftime('%Y-%m-%d %H:%M') if obj.last_login else 'Never'


class UserDetailSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = '__all__'
        read_only_fields = ['user_id', 'date_joined', 'last_login']
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def get_full_name(self, obj):
        return obj.get_full_name()


class UserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    send_welcome_email = serializers.BooleanField(default=True, write_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'role', 'department',
            'phone_number', 'address', 'date_of_birth', 'password',
            'send_welcome_email', 'is_active', 'is_verified'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        send_welcome_email = validated_data.pop('send_welcome_email', True)
        password = validated_data.pop('password', None)
        if not password:
            password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))

        user = User.objects.create_user(password=password, **validated_data)

        if send_welcome_email:
            subject = 'Welcome to HEC TCHAD - Your Account Details'
            message = f"""
            Dear {user.get_full_name()},
            
            Your account has been created successfully.
            
            Login Credentials:
            Email: {user.email}
            Password: {password}
            User ID: {user.user_id}
            
            Please change your password after first login.
            
            Best regards,
            HEC TCHAD Administration
            """
            send_mail(subject, message, settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=True)

        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'email', 'role', 'department',
            'phone_number', 'address', 'date_of_birth', 'is_active',
            'is_verified', 'academic_status', 'gpa', 'credits_earned',
            'specialization', 'courses_teaching', 'office_location'
        ]
        read_only_fields = ['user_id']

    def validate_email(self, value):
        user = self.instance
        if User.objects.exclude(pk=user.pk).filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value


class UserBulkActionSerializer(serializers.Serializer):
    user_ids = serializers.ListField(child=serializers.CharField(), allow_empty=False)
    action = serializers.ChoiceField(choices=[
        ('activate', 'Activate'),
        ('deactivate', 'Deactivate'),
        ('delete', 'Delete'),
        ('verify', 'Verify'),
        ('reset_password', 'Reset Password'),
    ])


class UserImportSerializer(serializers.Serializer):
    file = serializers.FileField()
    send_credentials = serializers.BooleanField(default=True)

    def validate_file(self, value):
        if not value.name.endswith('.csv'):
            raise serializers.ValidationError("Only CSV files are supported.")
        return value


class UserStatsSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    total_students = serializers.IntegerField()
    total_professors = serializers.IntegerField()
    total_admins = serializers.IntegerField()
    active_users = serializers.IntegerField()
    verified_users = serializers.IntegerField()
    users_by_department = serializers.DictField()
    recent_registrations = serializers.IntegerField()


# --------------------------------------------
# AI/ML Serializers
# --------------------------------------------

class AIModelPerformanceSerializer(serializers.ModelSerializer):
    model_type_display = serializers.CharField(source='get_model_type_display', read_only=True)
    accuracy_percentage = serializers.SerializerMethodField()

    class Meta:
        model = AIModelPerformance
        fields = '__all__'

    def get_accuracy_percentage(self, obj):
        return f"{obj.accuracy * 100:.1f}%"


class LearningPatternSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.get_full_name', read_only=True)
    effectiveness_score = serializers.SerializerMethodField()

    class Meta:
        model = LearningPattern
        fields = '__all__'

    def get_effectiveness_score(self, obj):
        score = (
            obj.video_lecture_usage * 0.25 +
            obj.ebook_usage * 0.20 +
            obj.practice_test_usage * 0.35 +
            obj.forum_participation * 0.20
        )
        return round(score, 1)


class AIRecommendationSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source='get_recommendation_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    target_info = serializers.SerializerMethodField()

    class Meta:
        model = AIRecommendation
        fields = '__all__'
        read_only_fields = ['recommendation_id', 'created_at', 'updated_at']

    def get_target_info(self, obj):
        info = {}
        if obj.target_user:
            info['user'] = {
                'id': obj.target_user.user_id,
                'name': obj.target_user.get_full_name()
            }
        if obj.target_course:
            info['course'] = {
                'code': obj.target_course.course_code,
                'name': obj.target_course.course_name
            }
        if obj.target_department:
            info['department'] = obj.target_department
        return info


class AIInsightSerializer(serializers.Serializer):
    insight_type = serializers.CharField()
    title = serializers.CharField()
    description = serializers.CharField()
    data = serializers.DictField()
    confidence = serializers.FloatField()
    recommendations = serializers.ListField()
    timestamp = serializers.DateTimeField()
