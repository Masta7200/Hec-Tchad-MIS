# apps/professors/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

app_name = 'professors'

urlpatterns = [
    # Dashboard endpoints
    
    path('dashboard/', views.ProfessorDashboardView.as_view(), name='dashboard'),
    path('dashboard/stats/', views.ProfessorDashboardView.as_view(), name='dashboard-stats'),
    
    
    # Course management - FIXED: Export endpoint BEFORE course detail
    path('courses/', views.ProfessorCoursesView.as_view(), name='courses'),
    path('courses/export/', views.export_courses, name='export-courses'),  # Export endpoint
    path('courses/<int:course_id>/', views.professor_course_detail, name='course-detail'),
    path('courses/<int:course_id>/students/', views.professor_course_students, name='course-students'),
    path('courses/<int:course_id>/analytics/', views.professor_course_analytics, name='course-analytics'),
    
    # Student management - Already correctly ordered
    path('students/', views.ProfessorStudentsView.as_view(), name='students'),
    path('students/export/', views.export_students, name='export-students'),  # Already before student_id
    path('students/<str:student_id>/', views.professor_student_detail, name='student-detail'),
    
    # Grade management - Already correctly ordered
    path('grades/', views.professor_grades, name='grades'),
    path('grades/export/', views.export_grades, name='export-grades'),  # Already before grade_id
    path('grades/<int:grade_id>/', views.update_grade, name='update-grade'),
    
    # Reports
    path('reports/generate/', views.generate_report, name='generate-report'),
    
    # Messages
    path('messages/', views.professor_messages, name='messages'),
    path('messages/send/', views.send_message, name='send-message'),
    
    # Analytics
    path('analytics/', views.professor_analytics, name='analytics'),
]