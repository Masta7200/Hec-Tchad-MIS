from django.db import models
from django.utils import timezone
from apps.accounts.models import User
import uuid


class SystemMetrics(models.Model):
    """Store system-wide metrics for analytics"""
    date = models.DateField(default=timezone.now)
    total_students = models.IntegerField(default=0)
    total_professors = models.IntegerField(default=0)
    total_courses = models.IntegerField(default=0)
    total_revenue = models.DecimalField(max_digits=15, decimal_places=2)
    active_users = models.IntegerField(default=0)
    new_enrollments = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'system_metrics'
        ordering = ['-date']
        unique_together = ['date']

    def __str__(self):
        return f"Metrics for {self.date}"


class PredictionModel(models.Model):
    """Store AI/ML predictions"""
    PREDICTION_TYPES = [
        ('ENROLLMENT', 'Enrollment Forecast'),
        ('REVENUE', 'Revenue Prediction'),
        ('PERFORMANCE', 'Performance Prediction'),
        ('RISK', 'Risk Assessment'),
    ]

    prediction_type = models.CharField(max_length=20, choices=PREDICTION_TYPES)
    target_date = models.DateField()
    predicted_value = models.JSONField()
    confidence_score = models.FloatField()
    actual_value = models.JSONField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'predictions'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_prediction_type_display()} - {self.target_date}"


class StudentRiskAssessment(models.Model):
    """Track at-risk students"""
    RISK_LEVELS = [
        ('LOW', 'Low Risk'),
        ('MEDIUM', 'Medium Risk'),
        ('HIGH', 'High Risk'),
    ]

    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='risk_assessments')
    risk_level = models.CharField(max_length=10, choices=RISK_LEVELS)
    risk_score = models.FloatField()
    factors = models.JSONField()
    recommendations = models.TextField()

    attendance_rate = models.FloatField()
    current_gpa = models.FloatField()
    predicted_gpa = models.FloatField()

    assessment_date = models.DateTimeField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = 'student_risk_assessments'
        ordering = ['-risk_score']

    def __str__(self):
        return f"{self.student.get_full_name()} - {self.risk_level}"


class DepartmentAnalytics(models.Model):
    """Department-wise analytics"""
    department_name = models.CharField(max_length=100)
    date = models.DateField(default=timezone.now)

    total_students = models.IntegerField(default=0)
    total_professors = models.IntegerField(default=0)
    total_courses = models.IntegerField(default=0)

    avg_gpa = models.FloatField(default=0.0)
    completion_rate = models.FloatField(default=0.0)
    satisfaction_rate = models.FloatField(default=0.0)

    revenue = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'department_analytics'
        unique_together = ['department_name', 'date']
        ordering = ['-date', 'department_name']

    def __str__(self):
        return f"{self.department_name} - {self.date}"


class AIModelPerformance(models.Model):
    """Track AI model performance metrics"""
    MODEL_TYPES = [
        ('ENROLLMENT_PREDICTION', 'Enrollment Prediction'),
        ('PERFORMANCE_PREDICTION', 'Performance Prediction'),
        ('RISK_ASSESSMENT', 'Risk Assessment'),
        ('COURSE_RECOMMENDATION', 'Course Recommendation'),
        ('CHATBOT', 'Chatbot'),
    ]

    model_type = models.CharField(max_length=30, choices=MODEL_TYPES)
    date = models.DateField(default=timezone.now)

    accuracy = models.FloatField()
    precision = models.FloatField()
    recall = models.FloatField()
    f1_score = models.FloatField()

    predictions_made = models.IntegerField(default=0)
    correct_predictions = models.IntegerField(default=0)

    model_version = models.CharField(max_length=20)
    training_data_size = models.IntegerField()
    last_trained = models.DateTimeField()

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ai_model_performance'
        unique_together = [['model_type', 'date']]
        ordering = ['-date']

    def __str__(self):
        return f"{self.get_model_type_display()} - {self.date}"


class LearningPattern(models.Model):
    """Student learning patterns analysis"""
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='learning_patterns')
    analysis_date = models.DateField(default=timezone.now)

    preferred_study_time = models.CharField(max_length=20)
    avg_study_hours_per_day = models.FloatField()
    most_active_day = models.CharField(max_length=10)

    video_lecture_usage = models.FloatField(default=0.0)
    ebook_usage = models.FloatField(default=0.0)
    practice_test_usage = models.FloatField(default=0.0)
    forum_participation = models.FloatField(default=0.0)

    learning_style = models.CharField(max_length=20)
    optimal_session_duration = models.IntegerField()
    retention_rate = models.FloatField()

    recommended_resources = models.JSONField(default=list)
    suggested_study_schedule = models.JSONField(default=dict)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'learning_patterns'
        unique_together = [['student', 'analysis_date']]
        ordering = ['-analysis_date']

    def __str__(self):
        return f"{self.student.get_full_name()} - {self.analysis_date}"


class AIRecommendation(models.Model):
    """AI-generated recommendations"""
    RECOMMENDATION_TYPES = [
        ('COURSE', 'Course Recommendation'),
        ('STUDY_PLAN', 'Study Plan'),
        ('INTERVENTION', 'Student Intervention'),
        ('RESOURCE', 'Resource Allocation'),
        ('SCHEDULE', 'Schedule Optimization'),
    ]

    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('ACCEPTED', 'Accepted'),
        ('REJECTED', 'Rejected'),
        ('IMPLEMENTED', 'Implemented'),
    ]

    recommendation_id = models.CharField(max_length=20, unique=True, editable=False)
    recommendation_type = models.CharField(max_length=20, choices=RECOMMENDATION_TYPES)

    target_user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True, related_name='ai_recommendations')
    target_course = models.ForeignKey('courses.Course', on_delete=models.CASCADE, null=True, blank=True)
    target_department = models.CharField(max_length=100, null=True, blank=True)

    title = models.CharField(max_length=200)
    description = models.TextField()
    action_items = models.JSONField(default=list)
    expected_impact = models.CharField(max_length=200)
    confidence_score = models.FloatField()

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    reviewed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='reviewed_recommendations')
    reviewed_at = models.DateTimeField(null=True, blank=True)
    implementation_notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ai_recommendations'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.get_status_display()}"

    def save(self, *args, **kwargs):
        if not self.recommendation_id:
            self.recommendation_id = f"REC-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)
