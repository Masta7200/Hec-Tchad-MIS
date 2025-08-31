from django.db import models
from django.conf import settings
from django.utils import timezone

# Import shared models from other apps
from apps.courses.models import Course, Assignment, CourseEnrollment, AssignmentSubmission
from apps.communications.models import Message
from apps.accounts.models import User


class Student(models.Model):
    """Extended student profile model"""
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='student_profile')
    student_id = models.CharField(max_length=20, unique=True, help_text="00003")
    
    # Personal Information
    phone = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    profile_picture = models.ImageField(upload_to='profile_pics/', blank=True, null=True)
    
    # Academic Information
    department = models.CharField(max_length=100, default='Computer Science')
    year_of_study = models.CharField(max_length=20, default='1st Year')
    enrollment_date = models.DateField(default=timezone.now)
    graduation_date = models.DateField(blank=True, null=True)
    
    # Academic Status
    is_active = models.BooleanField(default=True)
    current_semester = models.CharField(max_length=20, default='Fall 2024')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'students'
        verbose_name = 'Student'
        verbose_name_plural = 'Students'
    
    def __str__(self):
        return f"{self.student_id} - {self.user.get_full_name()}"
    
    @property
    def full_name(self):
        return self.user.get_full_name()
    
    @property
    def current_gpa(self):
        """Calculate current GPA"""
        enrollments = CourseEnrollment.objects.filter(
            student=self,
            status='ENROLLED'
        ).exclude(overall_grade__isnull=True)
        
        if not enrollments.exists():
            return 0.0
        
        total_points = 0
        total_credits = 0
        
        for enrollment in enrollments:
            if enrollment.overall_grade and enrollment.course.credits:
                # Convert percentage to grade points (assuming 4.0 scale)
                grade_point = (enrollment.overall_grade / 100) * 4.0
                total_points += grade_point * enrollment.course.credits
                total_credits += enrollment.course.credits
        
        return round(total_points / total_credits, 2) if total_credits > 0 else 0.0


class FinancialAid(models.Model):
    """Financial aid and scholarship model"""
    AID_TYPES = [
        ('scholarship', 'Scholarship'),
        ('grant', 'Grant'),
        ('loan', 'Student Loan'),
        ('work_study', 'Work Study'),
    ]
    
    AID_STATUS = [
        ('applied', 'Applied'),
        ('approved', 'Approved'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
    ]
    
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='financial_aids')
    
    # Aid Details
    name = models.CharField(max_length=200, help_text="Academic Excellence Scholarship")
    aid_type = models.CharField(max_length=20, choices=AID_TYPES)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)
    disbursed_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    # Status and Dates
    status = models.CharField(max_length=20, choices=AID_STATUS, default='applied')
    application_date = models.DateTimeField(auto_now_add=True)
    approval_date = models.DateTimeField(blank=True, null=True)
    next_disbursement = models.DateTimeField(blank=True, null=True)
    
    # Requirements
    requirements = models.TextField(help_text="Maintain GPA above 3.5")
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'financial_aids'
    
    def __str__(self):
        return f"{self.student.student_id} - {self.name}"
    
    @property
    def remaining_balance(self):
        return self.total_amount - self.disbursed_amount


class Notification(models.Model):
    """Student notification model"""
    NOTIFICATION_TYPES = [
        ('assignment', 'Assignment'),
        ('grade', 'Grade'),
        ('payment', 'Payment'),
        ('enrollment', 'Enrollment'),
        ('schedule', 'Schedule'),
        ('announcement', 'Announcement'),
        ('message', 'Message'),
        ('system', 'System'),
    ]
    
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='notifications')
    
    # Notification Content
    title = models.CharField(max_length=200)
    message = models.TextField()
    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPES)
    
    # Related Objects
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, blank=True, null=True)
    assignment = models.ForeignKey(Assignment, on_delete=models.SET_NULL, blank=True, null=True)
    # Note: Remove payment FK to avoid circular import if Payment model is removed
    
    # Status
    is_read = models.BooleanField(default=False)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(blank=True, null=True)
    
    class Meta:
        db_table = 'notifications'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.student.student_id} - {self.title}"


class StudentActivity(models.Model):
    """Track student activities for analytics"""
    ACTIVITY_TYPES = [
        ('login', 'Login'),
        ('course_view', 'Course View'),
        ('assignment_submit', 'Assignment Submit'),
        ('payment_made', 'Payment Made'),
        ('message_sent', 'Message Sent'),
        ('profile_update', 'Profile Update'),
        ('course_enroll', 'Course Enrollment'),
        ('course_drop', 'Course Drop'),
    ]
    
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='activities')
    activity_type = models.CharField(max_length=20, choices=ACTIVITY_TYPES)
    description = models.TextField(blank=True, null=True)
    
    # Related Objects
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, blank=True, null=True)
    assignment = models.ForeignKey(Assignment, on_delete=models.SET_NULL, blank=True, null=True)
    
    # Metadata
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    user_agent = models.TextField(blank=True, null=True)
    
    # Timestamp
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'student_activities'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.student.student_id} - {self.activity_type} - {self.created_at}"