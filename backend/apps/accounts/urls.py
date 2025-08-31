from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomTokenObtainPairView,
    ProfessorListView,
    RegisterView,
    UserListView,
    VerifyEmailView,
    PasswordResetRequestView,
    VerifyPasswordResetOTPView,
    PasswordResetView,
    ChangePasswordView,
    UserProfileView,
    LogoutView,
    get_current_user,
    UserManagementViewSet
)

app_name = 'accounts'

# Router for user management (admin)
user_router = DefaultRouter()
user_router.register(r'users', UserManagementViewSet, basename='user-management')

urlpatterns = [
    # Authentication
    path('login/', CustomTokenObtainPairView.as_view(), name='login'),
    path('register/', RegisterView.as_view(), name='register'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('users/', UserListView.as_view(), name='user-list'),
    path('professors/', ProfessorListView.as_view(), name='professor-list'),

    # Token management
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),

    # Email verification
    path('verify-email/', VerifyEmailView.as_view(), name='verify_email'),

    # Password reset
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('verify-otp/', VerifyPasswordResetOTPView.as_view(), name='verify_otp'),
    path('reset-password/', PasswordResetView.as_view(), name='reset_password'),

    # User profile
    path('me/', get_current_user, name='current_user'),
    path('profile/', UserProfileView.as_view(), name='profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),

    # User Management (admin)
    path('admin/', include(user_router.urls)),
    path('admin/users/', UserManagementViewSet.as_view({'get': 'list', 'post': 'create'}), name='user-list-create'),
    path('admin/users/<int:pk>/', UserManagementViewSet.as_view({'get': 'retrieve', 'put': 'update', 'delete': 'destroy'}), name='user-detail')
    
]