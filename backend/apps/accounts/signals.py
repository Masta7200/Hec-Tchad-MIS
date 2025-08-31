from django.db.models.signals import post_save
from django.dispatch import receiver
from django.core.mail import send_mail
from django.conf import settings
from .models import User


@receiver(post_save, sender=User)
def send_welcome_email(sender, instance, created, **kwargs):
    """Send welcome email to new users"""
    if created and instance.is_verified:
        subject = 'Welcome to HEC TCHAD Academic Management System'
        message = f"""
        Dear {instance.get_full_name()},
        
        Welcome to HEC TCHAD Academic Management System!
        
        Your account has been successfully created with the following details:
        - User ID: {instance.user_id}
        - Email: {instance.email}
        - Role: {instance.get_role_display()}
        
        You can now login to access your dashboard and all available features.
        
        Best regards,
        HEC TCHAD Team
        """
        
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [instance.email],
            fail_silently=True,
        )