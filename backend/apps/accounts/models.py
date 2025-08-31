from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone
import random
import string


class CustomUserManager(BaseUserManager):
    def create_user(self, email, first_name, last_name, password=None, **extra_fields):
        if not email:
            raise ValueError('The Email field must be set')
        
        email = self.normalize_email(email)
        user = self.model(
            email=email,
            first_name=first_name,
            last_name=last_name,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, first_name, last_name, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('role', 'ADMIN')

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        return self.create_user(email, first_name, last_name, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = [
        ('ADMIN', 'Administrator'),
        ('PROFESSOR', 'Professor'),
        ('STUDENT', 'Student'),
        ('FINANCE', 'Finance'),
        
    ]
    
    # Auto-generated ID field
    user_id = models.CharField(
        max_length=5,
        unique=True,
        editable=False,
        primary_key=False  # This is correct!
    )
    
    # Personal Information
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='STUDENT')
    
    # Status fields
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_verified = models.BooleanField(default=False)
    
    # Timestamps
    date_joined = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Additional fields
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    date_of_birth = models.DateField(null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profile_pics/', null=True, blank=True)
    
    # Additional fields for user management
    department = models.CharField(max_length=100, null=True, blank=True)
    enrollment_date = models.DateField(null=True, blank=True)
    graduation_date = models.DateField(null=True, blank=True)

    # Student specific fields
    student_id = models.CharField(max_length=20, null=True, blank=True, unique=True)
    gpa = models.FloatField(null=True, blank=True, default=0.0)
    credits_earned = models.IntegerField(null=True, blank=True, default=0)
    academic_status = models.CharField(
        max_length=20,
        choices=[
            ('ACTIVE', 'Active'),
            ('SUSPENDED', 'Suspended'),
            ('GRADUATED', 'Graduated'),
            ('DROPPED', 'Dropped Out'),
        ],
        default='ACTIVE'
    )

    # Professor specific fields
    employee_id = models.CharField(max_length=20, null=True, blank=True, unique=True)
    specialization = models.CharField(max_length=200, null=True, blank=True)
    courses_taught_count = models.IntegerField(null=True, blank=True, default=0)
    office_location = models.CharField(max_length=100, null=True, blank=True)

    objects = CustomUserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['first_name', 'last_name']
    
    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['role']),
            models.Index(fields=['department']),
            models.Index(fields=['is_active']),
        ]
    
    def __str__(self):
        return f"{self.user_id} - {self.get_full_name()}"
    
    def get_full_name(self):
        return f"{self.first_name} {self.last_name}"
    
    def get_short_name(self):
        return self.first_name
    
    def save(self, *args, **kwargs):
        if not self.user_id:
            self.user_id = self.generate_user_id()
        super().save(*args, **kwargs)
    
    def generate_user_id(self):
        """Generate a unique 5-digit user ID starting from 00001"""
        last_user = User.objects.all().order_by('user_id').last()
        if last_user:
            last_id = int(last_user.user_id)
            new_id = str(last_id + 1).zfill(5)
        else:
            new_id = '00001'
        
        # Ensure uniqueness
        while User.objects.filter(user_id=new_id).exists():
            new_id = str(int(new_id) + 1).zfill(5)
        
        return new_id
    
    @property
    def is_admin(self):
        return self.role == 'ADMIN'
    
    @property
    def is_professor(self):
        return self.role == 'PROFESSOR'
    
    @property
    def is_student(self):
        return self.role == 'STUDENT'
    @property
    def is_finance(self):
        return self.role == 'FINANCE'


class OTPVerification(models.Model):
    """Model to store OTP for email verification and password reset"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='otp_codes')
    otp = models.CharField(max_length=6)
    purpose = models.CharField(
        max_length=20,
        choices=[
            ('EMAIL_VERIFICATION', 'Email Verification'),
            ('PASSWORD_RESET', 'Password Reset'),
        ]
    )
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_used = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'otp_verifications'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.email} - {self.purpose} - {self.otp}"
    
    @property
    def is_expired(self):
        return timezone.now() > self.expires_at
    
    @classmethod
    def generate_otp(cls):
        """Generate a 6-digit OTP"""
        return ''.join(random.choices(string.digits, k=6))

