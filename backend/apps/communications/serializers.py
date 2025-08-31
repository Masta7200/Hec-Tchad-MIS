from rest_framework import serializers
from django.utils import timezone
from django.db.models import Q
from .models import Message, MessageRecipient, Announcement, MessageTemplate, ChatbotQuery
from apps.accounts.models import User
from apps.courses.models import Course


class MessageListSerializer(serializers.ModelSerializer):
    """Serializer for message listing"""
    sender_name = serializers.CharField(read_only=True)
    channel_list = serializers.ListField(source='channels', read_only=True)
    
    class Meta:
        model = Message
        fields = [
            'id', 'message_id', 'title', 'sender_name', 'recipient_type',
            'recipient_count', 'channel_list', 'priority', 'status',
            'scheduled_at', 'sent_at', 'open_rate', 'click_rate', 'created_at'
        ]


class MessageDetailSerializer(serializers.ModelSerializer):
    """Detailed message serializer"""
    sender_details = serializers.SerializerMethodField()
    performance_metrics = serializers.SerializerMethodField()
    
    class Meta:
        model = Message
        fields = '__all__'
        read_only_fields = ['message_id', 'recipient_count', 'open_count', 'click_count', 'open_rate', 'click_rate']
    
    def get_sender_details(self, obj):
        if obj.sender:
            return {
                'user_id': obj.sender.user_id,
                'name': obj.sender.get_full_name(),
                'email': obj.sender.email,
                'role': obj.sender.role
            }
        return None
    
    def get_performance_metrics(self, obj):
        if obj.status == 'SENT':
            return {
                'total_sent': obj.recipient_count,
                'opened': obj.open_count,
                'clicked': obj.click_count,
                'open_rate': f"{obj.open_rate:.1f}%",
                'click_rate': f"{obj.click_rate:.1f}%"
            }
        return None


class MessageCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating messages"""
    send_immediately = serializers.BooleanField(default=False, write_only=True)
    recipient_ids = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        write_only=True
    )
    
    class Meta:
        model = Message
        fields = [
            'title', 'content', 'recipient_type', 'recipient_filter',
            'recipient_ids', 'channels', 'priority', 'scheduled_at',
            'send_immediately', 'attachments'
        ]
    
    def validate_channels(self, value):
        valid_channels = ['EMAIL', 'SMS', 'APP']
        if not all(channel in valid_channels for channel in value):
            raise serializers.ValidationError("Invalid channel specified")
        return value
    
    def create(self, validated_data):
        send_immediately = validated_data.pop('send_immediately', False)
        recipient_ids = validated_data.pop('recipient_ids', [])
        
        # Set sender
        validated_data['sender'] = self.context['request'].user
        validated_data['sender_name'] = validated_data['sender'].get_full_name()
        
        # Create message
        message = Message.objects.create(**validated_data)
        
        # Calculate recipients
        recipients = self._get_recipients(message, recipient_ids)
        message.recipient_count = len(recipients)
        
        # Set status
        if send_immediately:
            message.status = 'SENDING'
            message.sent_at = timezone.now()
            # Trigger send task (implement with Celery)
        elif message.scheduled_at:
            message.status = 'SCHEDULED'
        
        message.save()
        
        # Create recipient records
        for recipient in recipients:
            MessageRecipient.objects.create(
                message=message,
                recipient=recipient
            )
        
        return message
    
    def _get_recipients(self, message, recipient_ids):
        """Get recipients based on recipient type and filters"""
        recipients = []
        
        if message.recipient_type == 'ALL':
            recipients = User.objects.filter(is_active=True)
        elif message.recipient_type == 'ALL_STUDENTS':
            recipients = User.objects.filter(role='STUDENT', is_active=True)
        elif message.recipient_type == 'ALL_PROFESSORS':
            recipients = User.objects.filter(role='PROFESSOR', is_active=True)
        elif message.recipient_type == 'DEPARTMENT':
            dept = message.recipient_filter.get('department')
            if dept:
                recipients = User.objects.filter(department=dept, is_active=True)
        elif message.recipient_type == 'COURSE':
            course_id = message.recipient_filter.get('course_id')
            if course_id:
                # Get enrolled students
                from apps.courses.models import CourseEnrollment
                enrollments = CourseEnrollment.objects.filter(
                    course_id=course_id,
                    status='ENROLLED'
                ).select_related('student')
                recipients = [e.student for e in enrollments]
        elif message.recipient_type == 'SELECTED':
            recipients = User.objects.filter(user_id__in=recipient_ids)
        
        return list(recipients)


class AnnouncementSerializer(serializers.ModelSerializer):
    """Serializer for announcements"""
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    is_current = serializers.BooleanField(read_only=True)
    
    class Meta:
        model = Announcement
        fields = '__all__'
        read_only_fields = ['announcement_id', 'view_count', 'created_by']
    
    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)


class MessageTemplateSerializer(serializers.ModelSerializer):
    """Serializer for message templates"""
    class Meta:
        model = MessageTemplate
        fields = '__all__'
        read_only_fields = ['created_by']
    
    def create(self, validated_data):
        validated_data['created_by'] = self.context['request'].user
        return super().create(validated_data)


class ChatbotQuerySerializer(serializers.ModelSerializer):
    """Serializer for chatbot queries"""
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    
    class Meta:
        model = ChatbotQuery
        fields = '__all__'
        read_only_fields = ['query_id', 'created_at']


class ChatbotStatsSerializer(serializers.Serializer):
    """Serializer for chatbot statistics"""
    total_queries = serializers.IntegerField()
    resolved_queries = serializers.IntegerField()
    escalated_queries = serializers.IntegerField()
    avg_response_time = serializers.FloatField()
    avg_satisfaction = serializers.FloatField()
    resolution_rate = serializers.FloatField()
    common_intents = serializers.ListField()
    queries_by_day = serializers.ListField()