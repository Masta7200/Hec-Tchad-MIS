from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CourseManagementViewSet, CourseEnrollmentListView

router = DefaultRouter()
router.register(r'courses', CourseManagementViewSet, basename='course-management')

app_name = 'courses'

urlpatterns = [
    path('', include(router.urls)),
    path('enrollments/', CourseEnrollmentListView.as_view(), name='course-enrollments'),
]