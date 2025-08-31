from rest_framework import serializers
from django.utils import timezone
from django.conf import settings

# Import models from students app
from .models import (
    Student, CourseEnrollment, AssignmentSubmission, Payment, 
    FinancialAid, Notification, StudentActivity
)

# Import models from other apps
from apps.courses.models import Course, Assignment
from apps.communications.models import Message
from apps.accounts.models import User

class UserSerializer(serializers.ModelSerializer):
    """User serializer for basic user info"""
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'full_name']
        read_only_fields = ['id', 'username']

class StudentProfileSerializer(serializers.ModelSerializer):
    """Student profile serializer"""
    user = UserSerializer(read_only=True)
    full_name = serializers.CharField(source='user.get_full_name', read_only=True)
    current_gpa = serializers.ReadOnlyField()
    
    class Meta:
        model = Student
        fields = [
            'id', 'user', 'student_id', 'full_name', 'phone', 'address',
            'date_of_birth', 'profile_picture', 'department', 'year_of_study',
            'enrollment_date', 'graduation_date', 'is_active', 'current_semester',
            'current_gpa', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'student_id', 'enrollment_date', 'created_at', 'updated_at']

class ProfessorSerializer(serializers.ModelSerializer):
    """Professor serializer - Uses User model with professor role"""
    full_name = serializers.CharField(source='get_full_name', read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'department', 'phone'
        ]

class CourseSerializer(serializers.ModelSerializer):
    """Course serializer"""
    enrolled_count = serializers.ReadOnlyField()
    available_slots = serializers.ReadOnlyField()
    is_enrolled = serializers.SerializerMethodField()
    professor_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Course
        fields = [
            'id', 'course_code', 'course_name', 'description', 'credits', 'department',
            'semester', 'academic_year', 'max_students', 'enrolled_students', 'available_slots',
            'status', 'is_enrolled', 'professor_name', 'created_at', 'updated_at'
        ]
    
    def get_is_enrolled(self, obj):
        """Check if current student is enrolled"""
        request = self.context.get('request')
        if request and hasattr(request.user, 'student_profile'):
            return CourseEnrollment.objects.filter(
                student=request.user.student_profile,
                course=obj,
                status='ENROLLED'
            ).exists()
        return False
    
    def get_professor_name(self, obj):
        """Get professor name for the course"""
        if obj.professor:
            return obj.professor.get_full_name()
        return None

class CourseEnrollmentSerializer(serializers.ModelSerializer):
    """Course enrollment serializer"""
    course = CourseSerializer(read_only=True)
    professor = ProfessorSerializer(read_only=True)
    student = StudentProfileSerializer(read_only=True)
    grade_point = serializers.SerializerMethodField()
    
    class Meta:
        model = CourseEnrollment
        fields = [
            'id', 'student', 'course', 'professor', 'enrollment_date',
            'status', 'is_active', 'final_grade', 'grade_percentage',
            'attendance_percentage', 'grade_point'
        ]
    
    def get_grade_point(self, obj):
        """Get grade point from the model method"""
        return obj.get_grade_point() if hasattr(obj, 'get_grade_point') else None

class ScheduleSerializer(serializers.ModelSerializer):
    """Schedule serializer"""
    course = CourseSerializer(read_only=True)
    professor = ProfessorSerializer(read_only=True)
    day_name = serializers.CharField(source='get_day_display', read_only=True)
    
    class Meta:
        model = Course  # Assuming Schedule is part of Course model
        fields = [
            'id', 'course', 'professor', 'day', 'day_name',
            'start_time', 'end_time', 'room'
        ]

class AssignmentSerializer(serializers.ModelSerializer):
    """Assignment serializer"""
    course = CourseSerializer(read_only=True)
    professor = ProfessorSerializer(source='created_by', read_only=True)
    is_overdue = serializers.ReadOnlyField()
    submission_status = serializers.SerializerMethodField()
    submitted_at = serializers.SerializerMethodField()
    score = serializers.SerializerMethodField()
    
    class Meta:
        model = Assignment
        fields = [
            'id', 'course', 'professor', 'title', 'description', 'assignment_type',
            'available_from', 'due_date', 'max_points', 'weight_percentage',
            'is_published', 'allow_late_submission', 'late_penalty_percentage',
            'is_overdue', 'submission_status', 'submitted_at', 'score',
            'created_at', 'updated_at'
        ]
    
    def get_submission_status(self, obj):
        """Get submission status for current student"""
        request = self.context.get('request')
        if request and hasattr(request.user, 'student_profile'):
            submission = AssignmentSubmission.objects.filter(
                assignment=obj, 
                student=request.user.student_profile
            ).first()
            return submission.status if submission else 'pending'
        return 'pending'
    
    def get_submitted_at(self, obj):
        """Get submission date for current student"""
        request = self.context.get('request')
        if request and hasattr(request.user, 'student_profile'):
            submission = AssignmentSubmission.objects.filter(
                assignment=obj, 
                student=request.user.student_profile
            ).first()
            return submission.submitted_at if submission else None
        return None
    
    def get_score(self, obj):
        """Get score for current student"""
        request = self.context.get('request')
        if request and hasattr(request.user, 'student_profile'):
            submission = AssignmentSubmission.objects.filter(
                assignment=obj, 
                student=request.user.student_profile
            ).first()
            return submission.score if submission else None
        return None

class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    """Assignment submission serializer"""
    assignment = AssignmentSerializer(read_only=True)
    student = StudentProfileSerializer(read_only=True)
    is_late = serializers.ReadOnlyField()
    
    class Meta:
        model = AssignmentSubmission
        fields = [
            'id', 'assignment', 'student', 'text_submission', 'file_submission',
            'comments', 'submitted_at', 'status', 'score', 'feedback',
            'graded_at', 'is_late', 'created_at', 'updated_at'
        ]
        read_only_fields = ['graded_at', 'graded_by']

class PaymentSerializer(serializers.ModelSerializer):
    """Payment serializer"""
    student = StudentProfileSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    is_overdue = serializers.ReadOnlyField()
    days_until_due = serializers.SerializerMethodField()
    
    class Meta:
        model = Payment
        fields = [
            'id', 'student', 'payment_code', 'payment_type', 'description',
            'amount', 'due_date', 'priority', 'payment_method', 'transaction_id',
            'status', 'paid_date', 'installment_number', 'total_installments',
            'course', 'is_overdue', 'days_until_due', 'created_at', 'updated_at'
        ]
        read_only_fields = ['payment_code', 'transaction_id', 'paid_date']
    
    def get_days_until_due(self, obj):
        """Calculate days until due date"""
        if obj.status != 'pending':
            return None
        delta = obj.due_date.date() - timezone.now().date()
        return delta.days

class FinancialAidSerializer(serializers.ModelSerializer):
    """Financial aid serializer"""
    student = StudentProfileSerializer(read_only=True)
    remaining_balance = serializers.ReadOnlyField()
    disbursement_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = FinancialAid
        fields = [
            'id', 'student', 'name', 'aid_type', 'total_amount', 'disbursed_amount',
            'remaining_balance', 'status', 'application_date', 'approval_date',
            'next_disbursement', 'requirements', 'disbursement_percentage',
            'created_at', 'updated_at'
        ]
    
    def get_disbursement_percentage(self, obj):
        """Calculate disbursement percentage"""
        if obj.total_amount > 0:
            return round((obj.disbursed_amount / obj.total_amount) * 100, 1)
        return 0

class MessageSerializer(serializers.ModelSerializer):
    """Message serializer"""
    sender = UserSerializer(read_only=True)
    recipient = UserSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    assignment = AssignmentSerializer(read_only=True)
    
    class Meta:
        model = Message
        fields = [
            'id', 'sender', 'recipient', 'title', 'content',
            'course', 'assignment', 'sent_at', 'read_at'
        ]
        read_only_fields = ['sender', 'sent_at']

class NotificationSerializer(serializers.ModelSerializer):
    """Notification serializer"""
    student = StudentProfileSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    assignment = AssignmentSerializer(read_only=True)
    payment = PaymentSerializer(read_only=True)
    time_since = serializers.SerializerMethodField()
    
    class Meta:
        model = Notification
        fields = [
            'id', 'student', 'title', 'message', 'notification_type',
            'course', 'assignment', 'payment', 'is_read', 'time_since',
            'created_at', 'read_at'
        ]
    
    def get_time_since(self, obj):
        """Get human readable time since notification"""
        delta = timezone.now() - obj.created_at
        if delta.days > 0:
            return f"{delta.days} days ago"
        elif delta.seconds > 3600:
            hours = delta.seconds // 3600
            return f"{hours} hours ago"
        elif delta.seconds > 60:
            minutes = delta.seconds // 60
            return f"{minutes} minutes ago"
        else:
            return "Just now"

class StudentActivitySerializer(serializers.ModelSerializer):
    """Student activity serializer"""
    student = StudentProfileSerializer(read_only=True)
    course = CourseSerializer(read_only=True)
    assignment = AssignmentSerializer(read_only=True)
    
    class Meta:
        model = StudentActivity
        fields = [
            'id', 'student', 'activity_type', 'description', 'course',
            'assignment', 'ip_address', 'user_agent', 'created_at'
        ]

# Dashboard specific serializers
class DashboardStatsSerializer(serializers.Serializer):
    """Dashboard statistics serializer"""
    total_courses = serializers.IntegerField()
    completed_assignments = serializers.IntegerField()
    pending_payments = serializers.IntegerField()
    current_gpa = serializers.FloatField()
    
    # Performance data for charts
    performance_data = serializers.ListField(child=serializers.DictField())
    grade_distribution = serializers.ListField(child=serializers.DictField())
    recent_activities = serializers.ListField(child=serializers.DictField())
    upcoming_classes = serializers.ListField(child=serializers.DictField())

class PaymentSummarySerializer(serializers.Serializer):
    """Payment summary serializer"""
    total_paid = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_pending = serializers.DecimalField(max_digits=10, decimal_places=2)
    total_due = serializers.DecimalField(max_digits=10, decimal_places=2)
    next_due_date = serializers.DateTimeField()
    financial_aid_total = serializers.DecimalField(max_digits=10, decimal_places=2)
    scholarship_amount = serializers.DecimalField(max_digits=10, decimal_places=2)

class CourseRecommendationSerializer(serializers.Serializer):
    """AI-powered course recommendation serializer"""
    course = CourseSerializer()
    match_score = serializers.IntegerField()
    reason = serializers.CharField()
    prerequisites_met = serializers.BooleanField()
    difficulty_match = serializers.CharField()

class ConversationSerializer(serializers.Serializer):
    """Conversation serializer for messaging"""
    id = serializers.IntegerField()
    participant = UserSerializer()
    participant_type = serializers.CharField()  # 'professor', 'admin'
    course = CourseSerializer(allow_null=True)
    last_message = serializers.CharField()
    last_message_time = serializers.DateTimeField()
    unread_count = serializers.IntegerField()
    is_online = serializers.BooleanField()
    is_pinned = serializers.BooleanField()

# File upload serializers
class ProfilePictureUploadSerializer(serializers.Serializer):
    """Profile picture upload serializer"""
    profile_picture = serializers.ImageField()

class AssignmentFileUploadSerializer(serializers.Serializer):
    """Assignment file upload serializer"""
    file = serializers.FileField()
    assignment_id = serializers.IntegerField()
    text_submission = serializers.CharField(required=False, allow_blank=True)
    comments = serializers.CharField(required=False, allow_blank=True)

class MessageFileUploadSerializer(serializers.Serializer):
    """Message file upload serializer"""
    attachment = serializers.FileField()
    recipient_id = serializers.IntegerField()
    content = serializers.CharField()
    subject = serializers.CharField(required=False, allow_blank=True)
    course_id = serializers.IntegerField(required=False, allow_null=True)

# Search and filter serializers
class CourseSearchSerializer(serializers.Serializer):
    """Course search parameters"""
    search = serializers.CharField(required=False, allow_blank=True)
    department = serializers.CharField(required=False, allow_blank=True)
    semester = serializers.CharField(required=False, allow_blank=True)
    credits = serializers.IntegerField(required=False, allow_null=True)
    availability = serializers.CharField(required=False, allow_blank=True)  # 'available', 'full'

class AssignmentFilterSerializer(serializers.Serializer):
    """Assignment filter parameters"""
    search = serializers.CharField(required=False, allow_blank=True)
    course_id = serializers.IntegerField(required=False, allow_null=True)
    status = serializers.CharField(required=False, allow_blank=True)  # 'pending', 'submitted', 'graded'
    priority = serializers.CharField(required=False, allow_blank=True)
    assignment_type = serializers.CharField(required=False, allow_blank=True)
    due_date_from = serializers.DateField(required=False, allow_null=True)
    due_date_to = serializers.DateField(required=False, allow_null=True)

class PaymentFilterSerializer(serializers.Serializer):
    """Payment filter parameters"""
    search = serializers.CharField(required=False, allow_blank=True)
    payment_type = serializers.CharField(required=False, allow_blank=True)
    status = serializers.CharField(required=False, allow_blank=True)
    semester = serializers.CharField(required=False, allow_blank=True)
    date_from = serializers.DateField(required=False, allow_null=True)
    date_to = serializers.DateField(required=False, allow_null=True)

# Bulk operation serializers
class BulkEnrollmentSerializer(serializers.Serializer):
    """Bulk course enrollment serializer"""
    course_ids = serializers.ListField(child=serializers.IntegerField())

class BulkMessageMarkReadSerializer(serializers.Serializer):
    """Bulk mark messages as read serializer"""
    message_ids = serializers.ListField(child=serializers.IntegerField())

class BulkNotificationMarkReadSerializer(serializers.Serializer):
    """Bulk mark notifications as read serializer"""
    notification_ids = serializers.ListField(child=serializers.IntegerField())

# Export serializers
class TranscriptExportSerializer(serializers.Serializer):
    """Transcript export parameters"""
    format = serializers.ChoiceField(choices=['pdf', 'json', 'csv'], default='pdf')
    include_grades = serializers.BooleanField(default=True)
    include_gpa = serializers.BooleanField(default=True)
    semester_filter = serializers.CharField(required=False, allow_blank=True)

class PaymentStatementExportSerializer(serializers.Serializer):
    """Payment statement export parameters"""
    format = serializers.ChoiceField(choices=['pdf', 'excel', 'csv'], default='pdf')
    date_from = serializers.DateField(required=False, allow_null=True)
    date_to = serializers.DateField(required=False, allow_null=True)
    payment_type = serializers.CharField(required=False, allow_blank=True)

# Analytics serializers
class PerformanceAnalyticsSerializer(serializers.Serializer):
    """Performance analytics serializer"""
    current_gpa = serializers.FloatField()
    gpa_trend = serializers.ListField(child=serializers.DictField())
    course_performance = serializers.ListField(child=serializers.DictField())
    assignment_completion_rate = serializers.FloatField()
    attendance_average = serializers.FloatField()
    improvement_suggestions = serializers.ListField(child=serializers.CharField())
    strength_areas = serializers.ListField(child=serializers.CharField())
    focus_areas = serializers.ListField(child=serializers.CharField())

class StudyRecommendationSerializer(serializers.Serializer):
    """AI study recommendation serializer"""
    recommendation_type = serializers.CharField()  # 'study_plan', 'resource', 'technique'
    title = serializers.CharField()
    description = serializers.CharField()
    priority = serializers.CharField()
    estimated_time = serializers.CharField()
    course = CourseSerializer(allow_null=True)
    resources = serializers.ListField(child=serializers.DictField())

# Chatbot serializers
class ChatbotMessageSerializer(serializers.Serializer):
    """Chatbot message serializer"""
    message = serializers.CharField()
    intent = serializers.CharField(required=False)
    context = serializers.DictField(required=False)

class ChatbotResponseSerializer(serializers.Serializer):
    """Chatbot response serializer"""
    response = serializers.CharField()
    intent = serializers.CharField()
    confidence = serializers.FloatField()
    quick_replies = serializers.ListField(child=serializers.CharField(), required=False)
    actions = serializers.ListField(child=serializers.DictField(), required=False)