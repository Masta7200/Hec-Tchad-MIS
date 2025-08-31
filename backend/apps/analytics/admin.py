from django.contrib import admin
from .models import SystemMetrics, PredictionModel, StudentRiskAssessment, DepartmentAnalytics


@admin.register(SystemMetrics)
class SystemMetricsAdmin(admin.ModelAdmin):
    list_display = ('date', 'total_students', 'total_professors', 'total_courses', 'total_revenue')
    list_filter = ('date',)
    ordering = ('-date',)


@admin.register(PredictionModel)
class PredictionModelAdmin(admin.ModelAdmin):
    list_display = ('prediction_type', 'target_date', 'confidence_score', 'created_at')
    list_filter = ('prediction_type', 'target_date')
    ordering = ('-created_at',)


@admin.register(StudentRiskAssessment)
class StudentRiskAssessmentAdmin(admin.ModelAdmin):
    list_display = ('student', 'risk_level', 'risk_score', 'attendance_rate', 'current_gpa', 'predicted_gpa')
    list_filter = ('risk_level', 'is_active')
    search_fields = ('student__email', 'student__first_name', 'student__last_name')
    ordering = ('-risk_score',)


@admin.register(DepartmentAnalytics)
class DepartmentAnalyticsAdmin(admin.ModelAdmin):
    list_display = ('department_name', 'date', 'total_students', 'avg_gpa', 'completion_rate', 'revenue')
    list_filter = ('department_name', 'date')
    ordering = ('-date', 'department_name')