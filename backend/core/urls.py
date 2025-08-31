from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework import permissions
from drf_yasg.views import get_schema_view
from drf_yasg import openapi

# API Documentation
schema_view = get_schema_view(
    openapi.Info(
        title="IAMS API",
        default_version='v1',
        description="Intelligent Academic Management System API Documentation",
        terms_of_service="https://www.hectchad.edu/terms/",
        contact=openapi.Contact(email="admin@hectchad.edu"),
        license=openapi.License(name="BSD License"),
    ),
    public=True,
    permission_classes=[permissions.AllowAny],
)

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),
    
    # API Documentation
    path('api/docs/', schema_view.with_ui('swagger', cache_timeout=0), name='schema-swagger-ui'),
    path('api/redoc/', schema_view.with_ui('redoc', cache_timeout=0), name='schema-redoc'),
    
    # Authentication & User Management
    path('api/auth/', include('apps.accounts.urls')),
    
    # Core Academic Management
    path('api/courses/', include('apps.courses.urls')),
    
    # Professor Portal
    path('api/professor/', include('apps.professors.urls')),
    
    # Student Portal
    path('api/students/', include('apps.students.urls')),
    
    # Analytics & AI Features
    path('api/analytics/', include('apps.analytics.urls')),
    path('api/', include('apps.analytics.urls')),  # Keep for backward compatibility
    
    # Communications
    path('api/communications/', include('apps.communications.urls')),
    
    path('api/finance/', include('apps.payments.urls')),
    
    path('api/examinations/', include('apps.examinations.urls')),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)