from django.db import models
from django.utils import timezone
from django.contrib.postgres.fields import ArrayField
from apps.accounts.models import User
import uuid
import json


class Message(models.Model):
    """Message model for communications"""
    PRIORITY_CHOICES = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('URGENT', 'Urgent'),
    ]
    
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('SCHEDULED', 'Scheduled'),
        ('SENDING', 'Sending'),
        ('SENT', 'Sent'),
        ('FAILED', 'Failed'),
    ]
    
    RECIPIENT_TYPES = [
        ('ALL', 'All Users'),
        ('ALL_STUDENTS', 'All Students'),
        ('ALL_PROFESSORS', 'All Professors'),
        ('DEPARTMENT', 'Specific Department'),
        ('COURSE', 'Specific Course'),
        ('SELECTED', 'Selected Users'),
    ]
    
    CHANNEL_CHOICES = [
        ('EMAIL', 'Email'),
        ('SMS', 'SMS'),
        ('APP', 'In-App Notification'),
    ]
    
    # Unique identifier
    message_id = models.CharField(max_length=20, unique=True, editable=False)
    
    # Message details
    title = models.CharField(max_length=200)
    content = models.TextField()
    
    # Sender information
    sender = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='sent_messages')
    sender_name = models.CharField(max_length=100, default='System')
    
    # Recipient configuration
    recipient_type = models.CharField(max_length=20, choices=RECIPIENT_TYPES)
    recipient_filter = models.JSONField(default=dict, blank=True)  # Store filter criteria
    recipient_count = models.IntegerField(default=0)
    
    # Delivery channels
    channels = models.JSONField(default=list)  # Store list of channels
    
    # Message settings
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='MEDIUM')
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='DRAFT')
    
    # Scheduling
    scheduled_at = models.DateTimeField(null=True, blank=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    
    # Performance metrics
    open_count = models.IntegerField(default=0)
    click_count = models.IntegerField(default=0)
    open_rate = models.FloatField(default=0.0)
    click_rate = models.FloatField(default=0.0)
    
    # Attachments
    attachments = models.JSONField(default=list, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'messages'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['sender']),
            models.Index(fields=['scheduled_at']),
        ]
    
    def __str__(self):
        return f"{self.title} - {self.status}"
    
    def save(self, *args, **kwargs):
        if not self.message_id:
            self.message_id = f"MSG-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)
    
    def calculate_metrics(self):
        """Calculate open and click rates"""
        if self.recipient_count > 0:
            self.open_rate = (self.open_count / self.recipient_count) * 100
            self.click_rate = (self.click_count / self.recipient_count) * 100
            self.save(update_fields=['open_rate', 'click_rate'])


class MessageRecipient(models.Model):
    """Track individual message recipients"""
    message = models.ForeignKey(Message, on_delete=models.CASCADE, related_name='recipients')
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    
    # Delivery status
    delivered = models.BooleanField(default=False)
    delivered_at = models.DateTimeField(null=True, blank=True)
    
    # Engagement tracking
    opened = models.BooleanField(default=False)
    opened_at = models.DateTimeField(null=True, blank=True)
    clicked = models.BooleanField(default=False)
    clicked_at = models.DateTimeField(null=True, blank=True)
    
    # Channel-specific delivery
    email_sent = models.BooleanField(default=False)
    sms_sent = models.BooleanField(default=False)
    app_notified = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'message_recipients'
        unique_together = [['message', 'recipient']]
    
    def __str__(self):
        return f"{self.message.title} -> {self.recipient.get_full_name()}"


class Announcement(models.Model):
    """Campus-wide announcements"""
    PRIORITY_CHOICES = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
    ]
    
    announcement_id = models.CharField(max_length=20, unique=True, editable=False)
    title = models.CharField(max_length=200)
    content = models.TextField()
    
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='MEDIUM')
    
    # Display period
    start_date = models.DateField()
    end_date = models.DateField()
    is_active = models.BooleanField(default=True)
    
    # Created by
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    
    # Analytics
    view_count = models.IntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'announcements'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.title
    
    def save(self, *args, **kwargs):
        if not self.announcement_id:
            self.announcement_id = f"ANN-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)
    
    @property
    def is_current(self):
        today = timezone.now().date()
        return self.is_active and self.start_date <= today <= self.end_date


class MessageTemplate(models.Model):
    """Reusable message templates"""
    TEMPLATE_TYPES = [
        ('WELCOME', 'Welcome Message'),
        ('REMINDER', 'Reminder'),
        ('ANNOUNCEMENT', 'Announcement'),
        ('NOTIFICATION', 'Notification'),
        ('CUSTOM', 'Custom'),
    ]
    
    name = models.CharField(max_length=100, unique=True)
    template_type = models.CharField(max_length=20, choices=TEMPLATE_TYPES)
    subject = models.CharField(max_length=200)
    content = models.TextField()
    variables = models.JSONField(default=list)  # List of template variables
    
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'message_templates'
        ordering = ['name']
    
    def __str__(self):
        return self.name


class ChatbotQuery(models.Model):
    """Store chatbot interactions"""
    query_id = models.CharField(max_length=20, unique=True, editable=False)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name='chatbot_queries')
    
    # Query details
    query_text = models.TextField()
    response_text = models.TextField()
    intent = models.CharField(max_length=100, null=True, blank=True)
    confidence_score = models.FloatField(default=0.0)
    
    # Resolution
    resolved = models.BooleanField(default=False)
    escalated_to_human = models.BooleanField(default=False)
    resolution_time = models.FloatField(null=True, blank=True)  # in seconds
    
    # Feedback
    user_satisfaction = models.IntegerField(null=True, blank=True)  # 1-5 rating
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'chatbot_queries'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Query {self.query_id} - {self.intent or 'Unknown'}"
    
    def save(self, *args, **kwargs):
        if not self.query_id:
            self.query_id = f"QRY-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)