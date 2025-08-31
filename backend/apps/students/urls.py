# apps/students/urls.py - FIXED VERSION FOR REAL COURSE INTEGRATION
from django.urls import path, include, re_path
from rest_framework.routers import DefaultRouter
from .views import (
    StudentViewSet, CourseViewSet, AssignmentViewSet, ScheduleViewSet,
    PaymentViewSet, MessageViewSet, NotificationViewSet, ChatbotViewSet,
    AnalyticsViewSet, ExportViewSet
)

# Create router and register viewsets
router = DefaultRouter()

# Register other viewsets with their prefixes (keep for other functionality)
router.register(r'legacy-courses', CourseViewSet, basename='student-courses')
router.register(r'assignments', AssignmentViewSet, basename='student-assignments')
router.register(r'schedule', ScheduleViewSet, basename='student-schedule')
router.register(r'payments', PaymentViewSet, basename='student-payments')
router.register(r'messages', MessageViewSet, basename='student-messages')
router.register(r'notifications', NotificationViewSet, basename='student-notifications')
router.register(r'chatbot', ChatbotViewSet, basename='student-chatbot')
router.register(r'analytics', AnalyticsViewSet, basename='student-analytics')
router.register(r'exports', ExportViewSet, basename='student-exports')

app_name = 'students'

urlpatterns = [
    # Profile management - Main endpoints
    path('profile/', StudentViewSet.as_view({'get': 'profile'}), name='profile'),
    path('profile/update/', StudentViewSet.as_view({'put': 'update_profile', 'patch': 'update_profile'}), name='update-profile'),
    path('profile/picture/', StudentViewSet.as_view({'post': 'upload_profile_picture'}), name='upload-picture'),
    
    # Dashboard endpoint - Main endpoint that frontend calls
    path('dashboard/', StudentViewSet.as_view({'get': 'dashboard'}), name='dashboard'),
    
    # ===== UPDATED COURSE OPERATIONS - NOW USING StudentViewSet METHODS =====
    # These endpoints now use the real database integration methods from StudentViewSet
    path('courses/enrolled/', StudentViewSet.as_view({'get': 'get_enrolled_courses'}), name='enrolled-courses'),
    path('courses/available/', StudentViewSet.as_view({'get': 'get_available_courses'}), name='available-courses'),
    path('courses/recommendations/', StudentViewSet.as_view({'get': 'get_course_recommendations'}), name='course-recommendations'),
    
    # Course enrollment/drop endpoints with regex for course_id parameter
    re_path(r'^courses/(?P<course_id>\d+)/enroll/$', StudentViewSet.as_view({'post': 'enroll_in_course'}), name='enroll-course'),
    re_path(r'^courses/(?P<course_id>\d+)/drop/$', StudentViewSet.as_view({'delete': 'drop_course'}), name='drop-course'),
    
    # Assignment operations
    path('assignments/', AssignmentViewSet.as_view({'get': 'list'}), name='assignments-list'),
    path('assignments/<int:pk>/submit/', AssignmentViewSet.as_view({'post': 'submit'}), name='submit-assignment'),
    path('assignments/<int:pk>/submission/', AssignmentViewSet.as_view({'get': 'submission'}), name='assignment-submission'),
    
    # Schedule operations
    path('schedule/', ScheduleViewSet.as_view({'get': 'list'}), name='schedule-list'),
    path('schedule/weekly/', ScheduleViewSet.as_view({'get': 'weekly'}), name='weekly-schedule'),
    path('schedule/today/', ScheduleViewSet.as_view({'get': 'today'}), name='today-schedule'),
    
    # Payment operations
    path('payments/', PaymentViewSet.as_view({'get': 'list'}), name='payments-list'),
    path('payments/summary/', PaymentViewSet.as_view({'get': 'summary'}), name='payment-summary'),
    path('payments/pending/', PaymentViewSet.as_view({'get': 'pending'}), name='pending-payments'),
    path('payments/history/', PaymentViewSet.as_view({'get': 'history'}), name='payment-history'),
    path('payments/initiate/', PaymentViewSet.as_view({'post': 'initiate'}), name='initiate-payment'),
    path('payments/<int:pk>/initiate/', PaymentViewSet.as_view({'post': 'initiate'}), name='initiate-specific-payment'),
    
    # Financial Aid
    path('financial-aid/status/', PaymentViewSet.as_view({'get': 'financial_aid_status'}), name='financial-aid-status'),
    path('financial-aid/apply/', PaymentViewSet.as_view({'post': 'apply_financial_aid'}), name='apply-financial-aid'),
    
    # Grades and Transcripts
    path('grades/', StudentViewSet.as_view({'get': 'grades'}), name='grades'),
    path('transcript/', StudentViewSet.as_view({'get': 'transcript'}), name='transcript'),
    
    # Attendance
    path('attendance/', StudentViewSet.as_view({'get': 'attendance'}), name='attendance'),
    
    # Library Resources
    path('library/resources/', StudentViewSet.as_view({'get': 'library_resources'}), name='library-resources'),
    path('library/resources/<int:pk>/download/', StudentViewSet.as_view({'get': 'download_resource'}), name='download-resource'),
    
    # Message operations
    path('messages/', MessageViewSet.as_view({'get': 'list'}), name='messages-list'),
    path('messages/conversations/', MessageViewSet.as_view({'get': 'conversations'}), name='conversations'),
    path('messages/with-user/', MessageViewSet.as_view({'get': 'with_user'}), name='messages-with-user'),
    
    # Notification operations
    path('notifications/', NotificationViewSet.as_view({'get': 'list'}), name='notifications-list'),
    path('notifications/<int:pk>/read/', NotificationViewSet.as_view({'patch': 'mark_read'}), name='mark-notification-read'),
    path('notifications/mark-all-read/', NotificationViewSet.as_view({'patch': 'mark_all_read'}), name='mark-all-notifications-read'),
    
    # Chatbot
    path('chatbot/chat/', ChatbotViewSet.as_view({'post': 'chat'}), name='chatbot-chat'),
    
    # Analytics
    path('analytics/', AnalyticsViewSet.as_view({'get': 'list'}), name='analytics-list'),
    path('analytics/performance/', AnalyticsViewSet.as_view({'get': 'performance'}), name='performance-analytics'),
    path('analytics/study-recommendations/', AnalyticsViewSet.as_view({'get': 'study_recommendations'}), name='study-recommendations'),
    
    # Reports and Exports
    path('reports/generate/', ExportViewSet.as_view({'post': 'generate'}), name='generate-report'),
    path('reports/<int:pk>/download/', ExportViewSet.as_view({'get': 'download'}), name='download-report'),
    path('exports/transcript/', ExportViewSet.as_view({'get': 'transcript'}), name='export-transcript'),
    path('exports/payment-statement/', ExportViewSet.as_view({'get': 'payment_statement'}), name='export-payment-statement'),
    
    # Include router URLs for any additional endpoints (moved to admin sub-path)
    path('admin/', include(router.urls)),
]

# Updated URL mappings that your frontend will now use:
# GET    /api/students/profile/                          - Get student profile
# PUT    /api/students/profile/update/                   - Update student profile  
# POST   /api/students/profile/picture/                  - Upload profile picture
# GET    /api/students/dashboard/                        - Get dashboard data

# ===== COURSE ENDPOINTS NOW USE REAL DATABASE =====
# GET    /api/students/courses/enrolled/                 - Get REAL enrolled courses from CourseEnrollment table
# GET    /api/students/courses/available/                - Get REAL available courses from Course table  
# GET    /api/students/courses/recommendations/          - Get AI-powered course recommendations
# POST   /api/students/courses/{id}/enroll/              - Enroll in course (creates CourseEnrollment record)
# DELETE /api/students/courses/{id}/drop/                - Drop course (updates CourseEnrollment status)

# All other endpoints remain the same...