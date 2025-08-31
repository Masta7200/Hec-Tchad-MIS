from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q, Count, Avg, Sum
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from datetime import timedelta
from rest_framework.views import APIView

from .models import Message, MessageRecipient, Announcement, MessageTemplate, ChatbotQuery
from .serializers import (
    MessageListSerializer, MessageDetailSerializer, MessageCreateSerializer,
    AnnouncementSerializer, MessageTemplateSerializer, ChatbotQuerySerializer,
    ChatbotStatsSerializer
)
from apps.analytics.permissions import IsAdminUser


# ----------------------------------------
# Message ViewSet
# ----------------------------------------

class MessageViewSet(viewsets.ModelViewSet):
    """Message management endpoints"""
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'priority', 'recipient_type']
    search_fields = ['title', 'content', 'sender_name']
    ordering_fields = ['created_at', 'scheduled_at', 'sent_at', 'priority']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = Message.objects.select_related('sender')
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter.upper())
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(created_at__lte=date_to)
        return queryset

    def get_serializer_class(self):
        if self.action == 'list':
            return MessageListSerializer
        elif self.action == 'create':
            return MessageCreateSerializer
        return MessageDetailSerializer

    @action(detail=True, methods=['post'])
    def send_now(self, request, pk=None):
        """Send a draft or scheduled message immediately"""
        message = self.get_object()
        if message.status not in ['DRAFT', 'SCHEDULED']:
            return Response(
                {'error': 'Message must be in DRAFT or SCHEDULED status'},
                status=status.HTTP_400_BAD_REQUEST
            )
        message.status = 'SENDING'
        message.sent_at = timezone.now()
        message.save()
        # Optionally: send_message_task.delay(message.id)
        return Response({
            'message': 'Message queued for sending',
            'message_id': message.message_id
        })

    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        """Duplicate a message"""
        original = self.get_object()
        duplicate = Message.objects.create(
            title=f"{original.title} (Copy)",
            content=original.content,
            sender=request.user,
            sender_name=request.user.get_full_name(),
            recipient_type=original.recipient_type,
            recipient_filter=original.recipient_filter,
            channels=original.channels,
            priority=original.priority,
            status='DRAFT'
        )
        serializer = MessageDetailSerializer(duplicate)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['get'])
    def recipients(self, request, pk=None):
        """Get message recipients with delivery status"""
        message = self.get_object()
        recipients = MessageRecipient.objects.filter(message=message).select_related('recipient')

        data = []
        for recipient in recipients:
            data.append({
                'user_id': recipient.recipient.user_id,
                'name': recipient.recipient.get_full_name(),
                'email': recipient.recipient.email,
                'delivered': recipient.delivered,
                'opened': recipient.opened,
                'clicked': recipient.clicked,
                'delivery_channels': {
                    'email': recipient.email_sent,
                    'sms': recipient.sms_sent,
                    'app': recipient.app_notified
                }
            })

        return Response(data)

    @action(detail=True, methods=['post'])
    def track_open(self, request, pk=None):
        """Track message open"""
        message = self.get_object()
        user_id = request.data.get('user_id')

        try:
            recipient = MessageRecipient.objects.get(
                message=message,
                recipient__user_id=user_id
            )
            if not recipient.opened:
                recipient.opened = True
                recipient.opened_at = timezone.now()
                recipient.save()
                message.open_count += 1
                message.calculate_metrics()
        except MessageRecipient.DoesNotExist:
            pass

        return Response({'status': 'tracked'})

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get messaging statistics"""
        days = int(request.query_params.get('days', 30))
        start_date = timezone.now() - timedelta(days=days)
        messages = Message.objects.filter(created_at__gte=start_date)

        stats = {
            'total_messages': messages.count(),
            'sent_messages': messages.filter(status='SENT').count(),
            'scheduled_messages': messages.filter(status='SCHEDULED').count(),
            'draft_messages': messages.filter(status='DRAFT').count(),
            'average_open_rate': messages.filter(status='SENT').aggregate(
                avg=Avg('open_rate')
            )['avg'] or 0,
            'average_click_rate': messages.filter(status='SENT').aggregate(
                avg=Avg('click_rate')
            )['avg'] or 0,
            'total_recipients': messages.aggregate(
                total=Sum('recipient_count')
            )['total'] or 0,
            'messages_by_channel': self._get_channel_stats(messages),
            'messages_by_priority': self._get_priority_stats(messages),
            'daily_trend': self._get_daily_trend(messages)
        }

        return Response(stats)

    def _get_channel_stats(self, messages):
        stats = {'EMAIL': 0, 'SMS': 0, 'APP': 0}
        for message in messages:
            for channel in message.channels:
                if channel in stats:
                    stats[channel] += 1
        return stats

    def _get_priority_stats(self, messages):
        return dict(
            messages.values('priority').annotate(count=Count('id')).values_list('priority', 'count')
        )

    def _get_daily_trend(self, messages):
        trend = []
        for i in range(7):
            date = timezone.now().date() - timedelta(days=i)
            count = messages.filter(created_at__date=date).count()
            trend.append({'date': date.strftime('%Y-%m-%d'), 'count': count})
        return list(reversed(trend))


# ----------------------------------------
# Announcement ViewSet
# ----------------------------------------

class AnnouncementViewSet(viewsets.ModelViewSet):
    """Announcement management endpoints"""
    queryset = Announcement.objects.all()
    serializer_class = AnnouncementSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['title', 'content']
    ordering_fields = ['created_at', 'priority', 'view_count']
    ordering = ['-created_at']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminUser()]
        return super().get_permissions()

    def get_queryset(self):
        queryset = super().get_queryset()
        active_only = self.request.query_params.get('active')
        if active_only:
            today = timezone.now().date()
            queryset = queryset.filter(
                is_active=True,
                start_date__lte=today,
                end_date__gte=today
            )
        return queryset

    @action(detail=True, methods=['post'])
    def increment_views(self, request, pk=None):
        """Increment view count"""
        announcement = self.get_object()
        announcement.view_count += 1
        announcement.save(update_fields=['view_count'])
        return Response({'view_count': announcement.view_count})


# ----------------------------------------
# MessageTemplate ViewSet
# ----------------------------------------

class MessageTemplateViewSet(viewsets.ModelViewSet):
    """Message template management"""
    queryset = MessageTemplate.objects.all()
    serializer_class = MessageTemplateSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdminUser]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name', 'subject', 'content']
    ordering = ['name']

    @action(detail=True, methods=['post'])
    def preview(self, request, pk=None):
        """Preview template with sample data"""
        template = self.get_object()
        sample_data = request.data.get('sample_data', {})
        content = template.content
        subject = template.subject

        for var in template.variables:
            placeholder = f"{{{{{var}}}}}"
            value = sample_data.get(var, f"[{var}]")
            content = content.replace(placeholder, str(value))
            subject = subject.replace(placeholder, str(value))

        return Response({
            'subject': subject,
            'content': content,
            'variables': template.variables
        })


# ----------------------------------------
# ChatbotQuery ViewSet
# ----------------------------------------

class ChatbotQueryViewSet(viewsets.ModelViewSet):
    """Chatbot query management"""
    queryset = ChatbotQuery.objects.select_related('user')
    serializer_class = ChatbotQuerySerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['resolved', 'escalated_to_human', 'intent']
    search_fields = ['query_text', 'response_text', 'intent']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = super().get_queryset()
        if self.request.user.role != 'ADMIN':
            queryset = queryset.filter(user=self.request.user)
        date_from = self.request.query_params.get('date_from')
        if date_from:
            queryset = queryset.filter(created_at__gte=date_from)
        return queryset

    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get chatbot statistics"""
        days = int(request.query_params.get('days', 30))
        start_date = timezone.now() - timedelta(days=days)
        queries = ChatbotQuery.objects.filter(created_at__gte=start_date)

        total_queries = queries.count()
        resolved_queries = queries.filter(resolved=True).count()
        escalated_queries = queries.filter(escalated_to_human=True).count()

        stats = {
            'total_queries': total_queries,
            'resolved_queries': resolved_queries,
            'escalated_queries': escalated_queries,
            'avg_response_time': queries.aggregate(avg=Avg('resolution_time'))['avg'] or 0,
            'avg_satisfaction': queries.exclude(user_satisfaction__isnull=True).aggregate(avg=Avg('user_satisfaction'))['avg'] or 0,
            'resolution_rate': (resolved_queries / total_queries * 100) if total_queries else 0,
            'common_intents': self._get_common_intents(queries),
            'queries_by_day': self._get_queries_by_day(queries)
        }

        serializer = ChatbotStatsSerializer(stats)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def ask(self, request):
        """Ask a question to the chatbot"""
        query_text = request.data.get('query', '')
        if not query_text:
            return Response({'error': 'Query text is required'}, status=status.HTTP_400_BAD_REQUEST)

        response_text, intent, confidence = self._process_query(query_text)
        query = ChatbotQuery.objects.create(
            user=request.user,
            query_text=query_text,
            response_text=response_text,
            intent=intent,
            confidence_score=confidence,
            resolved=confidence > 0.8,
            resolution_time=1.5  # Mock response time
        )

        return Response({
            'query_id': query.query_id,
            'response': response_text,
            'intent': intent,
            'confidence': confidence,
            'resolved': query.resolved
        })

    @action(detail=True, methods=['post'])
    def feedback(self, request, pk=None):
        """Submit feedback for a query"""
        query = self.get_object()
        rating = request.data.get('rating')
        if rating and 1 <= rating <= 5:
            query.user_satisfaction = rating
            query.save(update_fields=['user_satisfaction'])
            return Response({'message': 'Feedback recorded'})
        return Response({'error': 'Rating must be between 1 and 5'}, status=status.HTTP_400_BAD_REQUEST)

    def _get_common_intents(self, queries):
        intents = queries.exclude(intent__isnull=True).values('intent').annotate(
            count=Count('id')).order_by('-count')[:5]
        return list(intents)

    def _get_queries_by_day(self, queries):
        trend = []
        for i in range(7):
            date = timezone.now().date() - timedelta(days=i)
            count = queries.filter(created_at__date=date).count()
            trend.append({'date': date.strftime('%Y-%m-%d'), 'count': count})
        return list(reversed(trend))

    def _process_query(self, query_text):
        """Mock AI query processing for admin users"""
        query_lower = query_text.lower()
        if 'how do i add a user?' in query_lower or 'create user' in query_lower:
            return ("To add a new user, go to the User Management section and click 'Add User'.", 'user_management', 0.92)
        elif 'report' in query_lower or 'statistics' in query_lower:
            return ("Access detailed reports and statistics in the Analytics Dashboard.", 'analytics', 0.9)
        elif 'send announcement' in query_lower or 'announcement' in query_lower:
            return ("To send an announcement, use the Announcements section and click 'Create Announcement'.", 'announcement', 0.88)
        elif 'reset password' in query_lower:
            return ("You can reset a user's password from the User Management section by selecting the user and choosing 'Reset Password'.", 'password_reset', 0.95)
        elif 'course' in query_lower and 'manage' in query_lower:
            return ("Manage courses in the Course Management section. You can add, edit, or remove courses there.", 'course_management', 0.9)
        elif 'approve' in query_lower or 'pending' in query_lower:
            return ("Review and approve pending requests in the Approvals section.", 'approvals', 0.85)
        elif 'payment' in query_lower or 'fee' in query_lower:
            return ("Monitor and manage payments in the Finance section.", 'finance', 0.87)
        return ("I'm not sure about that. Please refer to the admin documentation or contact IT support.", 'general_inquiry', 0.3)


class MessageStatisticsView(APIView):
    def get(self, request):
        # Replace with your actual stats logic
        data = {
            "total": 100,
            "open_rate": 75,
            "click_rate": 40,
            # ...other stats...
        }
        return Response(data)