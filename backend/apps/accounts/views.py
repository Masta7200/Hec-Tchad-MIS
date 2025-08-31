from rest_framework import status, generics, permissions, viewsets, filters
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.parsers import MultiPartParser, FormParser
from django.contrib.auth import logout
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.db.models import Q, Count, Avg
from django_filters.rest_framework import DjangoFilterBackend
from django.core.paginator import Paginator
from django.shortcuts import get_object_or_404
from datetime import timedelta
import csv
import io
import random
import string
from rest_framework import generics
from .models import User, OTPVerification
from .serializers import (
    UserSerializer,
    RegisterSerializer,
    LoginSerializer,
    PasswordResetRequestSerializer,
    OTPVerificationSerializer,
    PasswordResetSerializer,
    ChangePasswordSerializer,
    # User management serializers:
    UserListSerializer, UserDetailSerializer, UserCreateSerializer, UserUpdateSerializer,
    UserBulkActionSerializer, UserImportSerializer, UserStatsSerializer
)


# --- AUTH & PROFILE VIEWS ---

class CustomTokenObtainPairView(TokenObtainPairView):
    """Custom JWT token view that includes user data"""
    def post(self, request, *args, **kwargs):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        # Update last login
        user.last_login = timezone.now()
        user.save(update_fields=['last_login'])
        return Response({
            'access': str(refresh.access_token),
            'refresh': str(refresh),
            'user': UserSerializer(user).data
        }, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    """User registration view"""
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        # Send verification email
        self.send_verification_email(user)
        return Response({
            'message': 'Registration successful! Please check your email for verification OTP.',
            'user': UserSerializer(user).data
        }, status=status.HTTP_201_CREATED)
    def send_verification_email(self, user):
        otp = OTPVerification.objects.filter(
            user=user,
            purpose='EMAIL_VERIFICATION',
            is_used=False
        ).order_by('-created_at').first()
        if otp:
            subject = 'HEC TCHAD - Email Verification'
            message = f"""
            Dear {user.get_full_name()},
            
            Your verification OTP is: {otp.otp}
            
            This OTP will expire in 30 minutes.
            
            Best regards,
            HEC TCHAD Team
            """
            print("Sending OTP to:", user.email)
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=False,
            )


class VerifyEmailView(APIView):
    """Verify email with OTP"""
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = OTPVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        otp_obj = serializer.validated_data['otp_obj']
        if otp_obj.purpose != 'EMAIL_VERIFICATION':
            return Response({'error': 'Invalid OTP for email verification.'}, status=status.HTTP_400_BAD_REQUEST)
        otp_obj.is_used = True
        otp_obj.save()
        user.is_verified = True
        user.save(update_fields=['is_verified'])
        return Response({'message': 'Email verified successfully! You can now login.'}, status=status.HTTP_200_OK)


class PasswordResetRequestView(APIView):
    """Request password reset OTP"""
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']
        user = User.objects.get(email=email)
        otp = OTPVerification.objects.create(
            user=user,
            otp=OTPVerification.generate_otp(),
            purpose='PASSWORD_RESET',
            expires_at=timezone.now() + timedelta(minutes=15)
        )
        self.send_password_reset_email(user, otp.otp)
        return Response({'message': 'Password reset OTP sent to your email.'}, status=status.HTTP_200_OK)
    def send_password_reset_email(self, user, otp):
        subject = 'HEC TCHAD - Password Reset OTP'
        message = f"""
        Dear {user.get_full_name()},
        
        Your password reset OTP is: {otp}
        
        This OTP will expire in 15 minutes.
        
        If you didn't request this, please ignore this email.
        
        Best regards,
        HEC TCHAD Team
        """
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )


class VerifyPasswordResetOTPView(APIView):
    """Verify OTP for password reset"""
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = OTPVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        otp_obj = serializer.validated_data['otp_obj']
        if otp_obj.purpose != 'PASSWORD_RESET':
            return Response({'error': 'Invalid OTP for password reset.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'message': 'OTP verified successfully! You can now reset your password.'}, status=status.HTTP_200_OK)


class PasswordResetView(APIView):
    """Reset password with OTP"""
    permission_classes = [permissions.AllowAny]
    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        otp_obj = serializer.validated_data['otp_obj']
        new_password = serializer.validated_data['new_password']
        otp_obj.is_used = True
        otp_obj.save()
        user.set_password(new_password)
        user.save()
        return Response({'message': 'Password reset successful! You can now login with your new password.'}, status=status.HTTP_200_OK)


class ChangePasswordView(APIView):
    """Change password for authenticated users"""
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Password changed successfully!'}, status=status.HTTP_200_OK)


class UserProfileView(generics.RetrieveUpdateAPIView):
    """Get and update user profile"""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    """Logout view"""
    permission_classes = [permissions.IsAuthenticated]
    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            logout(request)
            return Response({'message': 'Logout successful!'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def get_current_user(request):
    """Get current authenticated user"""
    serializer = UserSerializer(request.user)
    return Response(serializer.data)


# --- USER MANAGEMENT (ADMIN) VIEWS ---

class IsAdminUser(permissions.BasePermission):
    """Custom permission to only allow admins"""
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'ADMIN'


class UserManagementViewSet(viewsets.ModelViewSet):
    """User Management API endpoints"""
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['role', 'department', 'is_active', 'is_verified']
    search_fields = ['email', 'first_name', 'last_name', 'user_id', 'phone_number']
    ordering_fields = ['date_joined', 'last_login', 'first_name', 'last_name']
    ordering = ['-date_joined']

    def get_queryset(self):
        queryset = User.objects.all()
        if self.request.user.role != 'ADMIN':
            queryset = queryset.filter(user_id=self.request.user.user_id)
        role = self.request.query_params.get('role', None)
        if role and role != 'all':
            queryset = queryset.filter(role=role)
        department = self.request.query_params.get('department', None)
        if department and department != 'all':
            queryset = queryset.filter(department=department)
        status = self.request.query_params.get('status', None)
        if status == 'active':
            queryset = queryset.filter(is_active=True)
        elif status == 'inactive':
            queryset = queryset.filter(is_active=False)
        date_from = self.request.query_params.get('date_from', None)
        date_to = self.request.query_params.get('date_to', None)
        if date_from:
            queryset = queryset.filter(date_joined__gte=date_from)
        if date_to:
            queryset = queryset.filter(date_joined__lte=date_to)
        return queryset.select_related()

    def get_serializer_class(self):
        if self.action == 'list':
            return UserListSerializer
        elif self.action == 'create':
            return UserCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return UserUpdateSerializer
        return UserDetailSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        """Toggle user active status"""
        user = self.get_object()
        user.is_active = not user.is_active
        user.save()
        return Response({
            'message': f'User {"activated" if user.is_active else "deactivated"} successfully',
            'is_active': user.is_active
        })

    @action(detail=True, methods=['post'])
    def reset_password(self, request, pk=None):
        """Reset user password and send email"""
        user = self.get_object()
        new_password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
        user.set_password(new_password)
        user.save()
        from django.core.mail import send_mail
        from django.conf import settings
        send_mail(
            'Password Reset - HEC TCHAD',
            f'Your new password is: {new_password}\nPlease change it after login.',
            settings.DEFAULT_FROM_EMAIL,
            [user.email],
            fail_silently=False,
        )
        return Response({'message': 'Password reset successfully and sent to user email'})

    @action(detail=True, methods=['post'])
    def verify_user(self, request, pk=None):
        """Manually verify a user"""
        user = self.get_object()
        user.is_verified = True
        user.save()
        return Response({'message': 'User verified successfully'})

    @action(detail=False, methods=['post'])
    def bulk_action(self, request):
        """Perform bulk actions on multiple users"""
        serializer = UserBulkActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user_ids = serializer.validated_data['user_ids']
        action = serializer.validated_data['action']
        users = User.objects.filter(user_id__in=user_ids)
        count = users.count()
        if action == 'activate':
            users.update(is_active=True)
            message = f'{count} users activated successfully'
        elif action == 'deactivate':
            users.update(is_active=False)
            message = f'{count} users deactivated successfully'
        elif action == 'verify':
            users.update(is_verified=True)
            message = f'{count} users verified successfully'
        elif action == 'delete':
            if request.user.is_superuser:
                users.delete()
                message = f'{count} users deleted successfully'
            else:
                return Response({'error': 'Only superusers can delete users'}, status=status.HTTP_403_FORBIDDEN)
        elif action == 'reset_password':
            for user in users:
                new_password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
                user.set_password(new_password)
                user.save()
                # Optionally send email here
            message = f'Passwords reset for {count} users'
        return Response({'message': message})

    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def import_users(self, request):
        """Import users from CSV file"""
        serializer = UserImportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        csv_file = serializer.validated_data['file']
        send_credentials = serializer.validated_data['send_credentials']
        decoded_file = csv_file.read().decode('utf-8')
        io_string = io.StringIO(decoded_file)
        reader = csv.DictReader(io_string)
        created_count = 0
        errors = []
        for row_num, row in enumerate(reader, start=2):
            try:
                password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
                user = User.objects.create_user(
                    email=row['email'],
                    first_name=row['first_name'],
                    last_name=row['last_name'],
                    password=password,
                    role=row.get('role', 'STUDENT'),
                    department=row.get('department', ''),
                    phone_number=row.get('phone_number', ''),
                    is_verified=True
                )
                created_count += 1
                if send_credentials:
                    # Optionally send credentials email here
                    pass
            except Exception as e:
                errors.append(f"Row {row_num}: {str(e)}")
        return Response({
            'message': f'{created_count} users imported successfully',
            'errors': errors
        }, status=status.HTTP_201_CREATED if created_count > 0 else status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'])
    def export_users(self, request):
        """Export users to CSV"""
        queryset = self.filter_queryset(self.get_queryset())
        response = Response(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="users_export.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'User ID', 'Email', 'First Name', 'Last Name', 'Role',
            'Department', 'Phone', 'Active', 'Verified', 'Date Joined'
        ])
        for user in queryset:
            writer.writerow([
                user.user_id,
                user.email,
                user.first_name,
                user.last_name,
                user.role,
                user.department or '',
                user.phone_number or '',
                'Yes' if user.is_active else 'No',
                'Yes' if user.is_verified else 'No',
                user.date_joined.strftime('%Y-%m-%d')
            ])
        return response

    @action(detail=False, methods=['get'])
    def template(self, request):
        """Download CSV template for user import"""
        response = Response(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="user_import_template.csv"'
        writer = csv.writer(response)
        writer.writerow([
            'email', 'first_name', 'last_name', 'role', 'department', 'phone_number'
        ])
        writer.writerow([
            'john.doe@example.com', 'John', 'Doe', 'STUDENT', 'Computer Science', '+235 66 12 34 56'
        ])
        return response

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get user statistics"""
        queryset = self.get_queryset()
        stats = {
            'total_users': queryset.count(),
            'total_students': queryset.filter(role='STUDENT').count(),
            'total_professors': queryset.filter(role='PROFESSOR').count(),
            'total_admins': queryset.filter(role='ADMIN').count(),
            'total_finance': queryset.filter(role='FINANCE').count(),
            'active_users': queryset.filter(is_active=True).count(),
            'verified_users': queryset.filter(is_verified=True).count(),
            'users_by_department': dict(
                queryset.values('department').annotate(count=Count('user_id')).values_list('department', 'count')
            ),
            'recent_registrations': queryset.filter(
                date_joined__gte=timezone.now() - timedelta(days=7)
            ).count()
        }
        serializer = UserStatsSerializer(stats)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def departments(self, request):
        """Get list of all departments"""
        departments = User.objects.values_list('department', flat=True).distinct()
        departments = [d for d in departments if d]
        return Response(sorted(departments))

    def list(self, request, *args, **kwargs):
        """Override list to add custom pagination info"""
        queryset = self.filter_queryset(self.get_queryset())
        paginator = self.paginate_queryset(queryset)
        if paginator is not None:
            serializer = self.get_serializer(paginator, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

class UserListView(generics.ListAPIView):
    """General user list view with role filtering"""
    serializer_class = UserListSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    
    def get_queryset(self):
        queryset = User.objects.all()
        role = self.request.query_params.get('role', None)
        if role:
            queryset = queryset.filter(role=role)
        return queryset

class ProfessorListView(generics.ListAPIView):
    """Simple view to get professors for course management"""
    serializer_class = UserListSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    
    def get_queryset(self):
        return User.objects.filter(role='PROFESSOR', is_active=True)