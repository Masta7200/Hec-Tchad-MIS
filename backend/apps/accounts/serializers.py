from rest_framework import serializers
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from .models import OTPVerification
from django.utils import timezone
from datetime import timedelta
import random
import string

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    """Serializer for user details"""
    full_name = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'user_id', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'is_active', 'is_verified', 'date_joined',
            'phone_number', 'address', 'date_of_birth', 'profile_picture'
        ]
        read_only_fields = ['user_id', 'date_joined', 'is_verified']
    
    def get_full_name(self, obj):
        return obj.get_full_name()


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for user registration"""
    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    
    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'password', 
            'confirm_password', 'role', 'phone_number'
        ]
    
    def validate(self, attrs):
        if attrs['password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Password fields didn't match."
            })
        return attrs
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "A user with this email already exists."
            )
        return value
    
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        
        # Default role is STUDENT unless specified
        if 'role' not in validated_data:
            validated_data['role'] = 'STUDENT'
        
        user = User.objects.create_user(**validated_data)
        
        # Generate OTP for email verification
        otp = OTPVerification.objects.create(
            user=user,
            otp=OTPVerification.generate_otp(),
            purpose='EMAIL_VERIFICATION',
            expires_at=timezone.now() + timedelta(minutes=30)
        )
        
        # TODO: Send verification email with OTP
        
        
        return user


class LoginSerializer(serializers.Serializer):
    """Serializer for user login"""
    email = serializers.EmailField()
    password = serializers.CharField(style={'input_type': 'password'})
    
    def validate(self, attrs):
        email = attrs.get('email')
        password = attrs.get('password')
        
        if email and password:
            user = authenticate(
                request=self.context.get('request'),
                username=email,
                password=password
            )
            
            if not user:
                raise serializers.ValidationError(
                    'Unable to login with provided credentials.',
                    code='authentication'
                )
            
            if not user.is_active:
                raise serializers.ValidationError(
                    'User account is disabled.',
                    code='disabled'
                )
            
            if not user.is_verified:
                raise serializers.ValidationError(
                    'Email is not verified. Please check your email for OTP.',
                    code='not_verified'
                )
        else:
            raise serializers.ValidationError(
                'Must include "email" and "password".',
                code='required'
            )
        
        attrs['user'] = user
        return attrs


class PasswordResetRequestSerializer(serializers.Serializer):
    """Serializer for requesting password reset"""
    email = serializers.EmailField()
    
    def validate_email(self, value):
        try:
            user = User.objects.get(email=value)
        except User.DoesNotExist:
            raise serializers.ValidationError(
                "No user found with this email address."
            )
        
        if not user.is_active:
            raise serializers.ValidationError(
                "User account is disabled."
            )
        
        return value


class OTPVerificationSerializer(serializers.Serializer):
    """Serializer for OTP verification"""
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6, min_length=6)
    
    def validate(self, attrs):
        email = attrs.get('email')
        otp = attrs.get('otp')
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid email address.")
        
        # Get the latest OTP for this user
        otp_obj = OTPVerification.objects.filter(
            user=user,
            otp=otp,
            is_used=False
        ).order_by('-created_at').first()
        
        if not otp_obj:
            raise serializers.ValidationError("Invalid OTP.")
        
        if otp_obj.is_expired:
            raise serializers.ValidationError("OTP has expired.")
        
        attrs['user'] = user
        attrs['otp_obj'] = otp_obj
        return attrs


class PasswordResetSerializer(serializers.Serializer):
    """Serializer for password reset"""
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6, min_length=6)
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Password fields didn't match."
            })
        
        # Validate OTP
        email = attrs.get('email')
        otp = attrs.get('otp')
        
        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid email address.")
        
        otp_obj = OTPVerification.objects.filter(
            user=user,
            otp=otp,
            purpose='PASSWORD_RESET',
            is_used=False
        ).order_by('-created_at').first()
        
        if not otp_obj:
            raise serializers.ValidationError("Invalid OTP.")
        
        if otp_obj.is_expired:
            raise serializers.ValidationError("OTP has expired.")
        
        attrs['user'] = user
        attrs['otp_obj'] = otp_obj
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for changing password (for authenticated users)"""
    current_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    new_password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={'input_type': 'password'}
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'}
    )
    
    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError({
                "confirm_password": "Password fields didn't match."
            })
        return attrs
    
    def validate_current_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value


class UserListSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()
    last_login_formatted = serializers.SerializerMethodField()
    
    class Meta:
        model = User
        fields = [
            'user_id', 'email', 'first_name', 'last_name', 'full_name',
            'role', 'department', 'is_active', 'is_verified',
            'date_joined', 'last_login', 'last_login_formatted',
            'phone_number', 'gpa', 'credits_earned', 'courses_teaching'
        ]
    
    def get_full_name(self, obj):
        return obj.get_full_name()
    
    def get_last_login_formatted(self, obj):
        if obj.last_login:
            return obj.last_login.strftime('%Y-%m-%d %H:%M')
        return 'Never'


class UserDetailSerializer(serializers.ModelSerializer):
    """Detailed user serializer"""
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = '__all__'
        read_only_fields = ['user_id', 'date_joined', 'last_login']
        extra_kwargs = {
            'password': {'write_only': True}
        }

    def get_full_name(self, obj):
        return obj.get_full_name()


class UserCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating new users"""
    password = serializers.CharField(write_only=True, required=False)
    send_welcome_email = serializers.BooleanField(default=True, write_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'role', 'department',
            'phone_number', 'address', 'date_of_birth', 'password',
            'send_welcome_email', 'is_active', 'is_verified'
        ]

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def create(self, validated_data):
        send_welcome_email = validated_data.pop('send_welcome_email', True)
        password = validated_data.pop('password', None)
        if not password:
            password = ''.join(random.choices(string.ascii_letters + string.digits, k=12))
        user = User.objects.create_user(
            password=password,
            **validated_data
        )
        if send_welcome_email:
            from django.core.mail import send_mail
            from django.conf import settings
            subject = 'Welcome to HEC TCHAD - Your Account Details'
            message = f"""
            Dear {user.get_full_name()},
            
            Your account has been created successfully.
            
            Login Credentials:
            Email: {user.email}
            Password: {password}
            User ID: {user.user_id}
            
            Please change your password after first login.
            
            Best regards,
            HEC TCHAD Administration
            """
            send_mail(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
        return user


class UserUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating users"""
    class Meta:
        model = User
        fields = [
            'first_name', 'last_name', 'email', 'role', 'department',
            'phone_number', 'address', 'date_of_birth', 'is_active',
            'is_verified', 'academic_status', 'gpa', 'credits_earned',
            'specialization', 'courses_teaching', 'office_location'
        ]
        read_only_fields = ['user_id']

    def validate_email(self, value):
        user = self.instance
        if User.objects.exclude(pk=user.pk).filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value


class UserBulkActionSerializer(serializers.Serializer):
    """Serializer for bulk actions"""
    user_ids = serializers.ListField(
        child=serializers.CharField(),
        allow_empty=False
    )
    action = serializers.ChoiceField(choices=[
        ('activate', 'Activate'),
        ('deactivate', 'Deactivate'),
        ('delete', 'Delete'),
        ('verify', 'Verify'),
        ('reset_password', 'Reset Password'),
    ])


class UserImportSerializer(serializers.Serializer):
    """Serializer for importing users via CSV"""
    file = serializers.FileField()
    send_credentials = serializers.BooleanField(default=True)

    def validate_file(self, value):
        if not value.name.endswith('.csv'):
            raise serializers.ValidationError("Only CSV files are supported.")
        return value


class UserStatsSerializer(serializers.Serializer):
    """Serializer for user statistics"""
    total_users = serializers.IntegerField()
    total_students = serializers.IntegerField()
    total_professors = serializers.IntegerField()
    total_admins = serializers.IntegerField()
    active_users = serializers.IntegerField()
    verified_users = serializers.IntegerField()
    users_by_department = serializers.DictField()
    recent_registrations = serializers.IntegerField()