from django.db import models
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator
from apps.accounts.models import User
import uuid


class Course(models.Model):
    """Course model with all required fields"""
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('INACTIVE', 'Inactive'),
        ('COMPLETED', 'Completed'),
        ('ARCHIVED', 'Archived'),
    ]
    
    SEMESTER_CHOICES = [
        ('FALL', 'Fall'),
        ('SPRING', 'Spring'),
        ('SUMMER', 'Summer'),
    ]
    
    # Unique identifier
    course_id = models.CharField(max_length=20, unique=True, editable=False)
    course_code = models.CharField(max_length=20, unique=True)
    course_name = models.CharField(max_length=200)
    
    # Course details
    description = models.TextField()
    department = models.CharField(max_length=100)
    credits = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(6)])
    
    # Professor assignment
    professor = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='courses_teaching',
        limit_choices_to={'role': 'PROFESSOR'}
    )
    
    # Enrollment details
    max_students = models.IntegerField(validators=[MinValueValidator(1)])
    enrolled_students = models.IntegerField(default=0)
    
    # Schedule
    semester = models.CharField(max_length=10, choices=SEMESTER_CHOICES)
    academic_year = models.CharField(max_length=9)  # e.g., "2024-2025"
    start_date = models.DateField()
    end_date = models.DateField()
    
    # Financial
    tuition_fee = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    
    # Status
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='ACTIVE')
    is_online = models.BooleanField(default=False)
    
    # Prerequisites
    prerequisites = models.ManyToManyField('self', symmetrical=False, blank=True, related_name='prerequisite_for')
    
    # Analytics fields
    completion_rate = models.FloatField(default=0.0)
    average_grade = models.FloatField(default=0.0)
    rating = models.FloatField(default=0.0, validators=[MinValueValidator(0), MaxValueValidator(5)])
    total_ratings = models.IntegerField(default=0)
    
    # Materials count
    materials_count = models.IntegerField(default=0)
    assignments_count = models.IntegerField(default=0)
    exams_count = models.IntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='courses_created'
    )
    
    class Meta:
        db_table = 'courses'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['course_code']),
            models.Index(fields=['department']),
            models.Index(fields=['status']),
            models.Index(fields=['professor']),
        ]
    
    def __str__(self):
        return f"{self.course_code} - {self.course_name}"
    
    def save(self, *args, **kwargs):
        if not self.course_id:
            # Generate unique course ID
            self.course_id = f"CRS-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)
    
    @property
    def available_seats(self):
        return self.max_students - self.enrolled_students
    
    @property
    def is_full(self):
        return self.enrolled_students >= self.max_students
    
    @property
    def enrollment_percentage(self):
        if self.max_students > 0:
            return (self.enrolled_students / self.max_students) * 100
        return 0
    
    @property
    def total_revenue(self):
        return self.tuition_fee * self.enrolled_students


class CourseSchedule(models.Model):
    """Course schedule for weekly classes"""
    DAYS_OF_WEEK = [
        ('MON', 'Monday'),
        ('TUE', 'Tuesday'),
        ('WED', 'Wednesday'),
        ('THU', 'Thursday'),
        ('FRI', 'Friday'),
        ('SAT', 'Saturday'),
        ('SUN', 'Sunday'),
    ]
    
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='schedules')
    day = models.CharField(max_length=3, choices=DAYS_OF_WEEK)
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=50)
    
    class Meta:
        db_table = 'course_schedules'
        ordering = ['day', 'start_time']
        unique_together = [['course', 'day', 'start_time']]
    
    def __str__(self):
        return f"{self.get_day_display()} {self.start_time}-{self.end_time} ({self.room})"


class CourseEnrollment(models.Model):
    """Student enrollment in courses"""
    ENROLLMENT_STATUS = [
        ('ENROLLED', 'Enrolled'),
        ('COMPLETED', 'Completed'),
        ('DROPPED', 'Dropped'),
        ('FAILED', 'Failed'),
    ]
    
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='enrollments')
    student = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='course_enrollments',
        limit_choices_to={'role': 'STUDENT'}
    )
    
    enrollment_date = models.DateTimeField(default=timezone.now)
    status = models.CharField(max_length=10, choices=ENROLLMENT_STATUS, default='ENROLLED')
    
    # Grades
    midterm_grade = models.FloatField(null=True, blank=True)
    final_grade = models.FloatField(null=True, blank=True)
    overall_grade = models.FloatField(null=True, blank=True)
    
    # Progress tracking
    attendance_rate = models.FloatField(default=100.0)
    assignments_completed = models.IntegerField(default=0)
    
    class Meta:
        db_table = 'course_enrollments'
        unique_together = [['course', 'student']]
        ordering = ['-enrollment_date']
    
    def __str__(self):
        return f"{self.student.get_full_name()} - {self.course.course_code}"
    

class Assignment(models.Model):
    """Course assignments and exams"""
    ASSIGNMENT_TYPES = [
        ('HOMEWORK', 'Homework'),
        ('QUIZ', 'Quiz'),
        ('MIDTERM', 'Midterm Exam'),
        ('FINAL', 'Final Exam'),
        ('PROJECT', 'Project'),
        ('LAB', 'Lab Exercise'),
        ('PRESENTATION', 'Presentation'),
    ]
    
    # Link to course
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='assignments')
    
    # Assignment details
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    assignment_type = models.CharField(max_length=20, choices=ASSIGNMENT_TYPES, default='HOMEWORK')
    
    # Scoring
    max_points = models.FloatField(default=100, validators=[MinValueValidator(0)])
    weight_percentage = models.FloatField(default=10, validators=[MinValueValidator(0), MaxValueValidator(100)])
    
    # Dates
    due_date = models.DateTimeField()
    available_from = models.DateTimeField(default=timezone.now)
    
    # Settings
    is_published = models.BooleanField(default=False)
    allow_late_submission = models.BooleanField(default=True)
    late_penalty_percentage = models.FloatField(default=10, validators=[MinValueValidator(0), MaxValueValidator(100)])
    
    # File attachment
    attachment = models.FileField(upload_to='assignments/', blank=True, null=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    
    class Meta:
        db_table = 'course_assignments'
        ordering = ['-due_date']
        indexes = [
            models.Index(fields=['course', 'due_date']),
            models.Index(fields=['assignment_type']),
        ]
    
    def __str__(self):
        return f"{self.course.course_code} - {self.title}"
    
    @property
    def is_overdue(self):
        return timezone.now() > self.due_date
    
    @property
    def submissions_count(self):
        return self.submissions.count()
    
    @property
    def graded_count(self):
        return self.submissions.exclude(grade__isnull=True).count()


class AssignmentSubmission(models.Model):
    """Student submissions for assignments"""
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='submissions')
    student = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='assignment_submissions',
        limit_choices_to={'role': 'STUDENT'}
    )
    
    # Submission content
    submission_text = models.TextField(blank=True)
    file_attachment = models.FileField(upload_to='submissions/', blank=True, null=True)
    
    # Submission details
    submitted_at = models.DateTimeField(auto_now_add=True)
    is_late = models.BooleanField(default=False)
    
    # Grading
    grade = models.FloatField(null=True, blank=True, validators=[MinValueValidator(0)])
    feedback = models.TextField(blank=True)
    graded_at = models.DateTimeField(null=True, blank=True)
    graded_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True, 
        related_name='graded_submissions'
    )
    
    class Meta:
        db_table = 'assignment_submissions'
        unique_together = [['assignment', 'student']]
        ordering = ['-submitted_at']
        indexes = [
            models.Index(fields=['assignment', 'student']),
            models.Index(fields=['submitted_at']),
        ]
    
    def __str__(self):
        return f"{self.student.get_full_name()} - {self.assignment.title}"
    
    def save(self, *args, **kwargs):
        # Check if submission is late
        if not self.pk:  # Only on creation
            self.is_late = timezone.now() > self.assignment.due_date
        super().save(*args, **kwargs)
    
    @property
    def percentage_score(self):
        if self.grade is not None and self.assignment.max_points > 0:
            return (self.grade / self.assignment.max_points) * 100
        return None


class Attendance(models.Model):
    """Daily attendance tracking"""
    ATTENDANCE_STATUS = [
        ('PRESENT', 'Present'),
        ('ABSENT', 'Absent'),
        ('LATE', 'Late'),
        ('EXCUSED', 'Excused'),
    ]
    
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='attendance_records')
    student = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='attendance_records',
        limit_choices_to={'role': 'STUDENT'}
    )
    
    date = models.DateField()
    status = models.CharField(max_length=10, choices=ATTENDANCE_STATUS, default='PRESENT')
    notes = models.TextField(blank=True)
    
    # Tracking
    recorded_by = models.ForeignKey(
        User, 
        on_delete=models.SET_NULL, 
        null=True,
        related_name='recorded_attendances'
    )
    recorded_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'course_attendance'
        unique_together = [['course', 'student', 'date']]
        ordering = ['-date']
        indexes = [
            models.Index(fields=['course', 'date']),
            models.Index(fields=['student', 'date']),
        ]
    
    def __str__(self):
        return f"{self.student.get_full_name()} - {self.course.course_code} - {self.date}: {self.status}"


class CourseMaterial(models.Model):
    """Course materials and resources"""
    MATERIAL_TYPES = [
        ('LECTURE', 'Lecture Notes'),
        ('READING', 'Reading Material'),
        ('VIDEO', 'Video'),
        ('PRESENTATION', 'Presentation'),
        ('DOCUMENT', 'Document'),
        ('LINK', 'External Link'),
        ('RESOURCE', 'Resource'),
    ]
    
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='materials')
    
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    material_type = models.CharField(max_length=20, choices=MATERIAL_TYPES, default='DOCUMENT')
    
    # Content
    file_attachment = models.FileField(upload_to='course_materials/', blank=True, null=True)
    external_url = models.URLField(blank=True)
    content = models.TextField(blank=True)
    
    # Access control
    is_published = models.BooleanField(default=True)
    available_from = models.DateTimeField(default=timezone.now)
    available_until = models.DateTimeField(null=True, blank=True)
    
    # Organization
    order = models.IntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    uploaded_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    
    class Meta:
        db_table = 'course_materials'
        ordering = ['order', '-created_at']
        indexes = [
            models.Index(fields=['course', 'is_published']),
            models.Index(fields=['material_type']),
        ]
    
    def __str__(self):
        return f"{self.course.course_code} - {self.title}"


class StudentProgress(models.Model):
    """Track student progress in course"""
    enrollment = models.OneToOneField(
        CourseEnrollment, 
        on_delete=models.CASCADE, 
        related_name='progress'
    )
    
    # Calculated metrics
    total_assignments = models.IntegerField(default=0)
    completed_assignments = models.IntegerField(default=0)
    average_assignment_grade = models.FloatField(default=0.0)
    
    # Attendance metrics
    total_classes = models.IntegerField(default=0)
    attended_classes = models.IntegerField(default=0)
    attendance_percentage = models.FloatField(default=100.0)
    
    # Performance indicators
    is_at_risk = models.BooleanField(default=False)
    risk_factors = models.JSONField(default=list, blank=True)
    
    # Engagement metrics
    last_activity = models.DateTimeField(null=True, blank=True)
    materials_accessed = models.IntegerField(default=0)
    
    # Predictions (for AI features)
    predicted_final_grade = models.FloatField(null=True, blank=True)
    success_probability = models.FloatField(null=True, blank=True)
    
    # Timestamps
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'student_progress'
    
    def __str__(self):
        return f"{self.enrollment.student.get_full_name()} - {self.enrollment.course.course_code} Progress"
    
    @property
    def completion_percentage(self):
        if self.total_assignments > 0:
            return (self.completed_assignments / self.total_assignments) * 100
        return 0