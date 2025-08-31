# apps/analytics/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AdminDashboardViewSet, AIAnalyticsViewSet, CommunicationsViewSet

# Create router for ViewSets
router = DefaultRouter()
router.register(r'admin-dashboard', AdminDashboardViewSet, basename='admin-dashboard')
router.register(r'ai-analytics', AIAnalyticsViewSet, basename='ai-analytics')
router.register(r'communications', CommunicationsViewSet, basename='communications')

# URL patterns
urlpatterns = [
    # Include router URLs
    path('', include(router.urls)),
    
    # Specific communications endpoints to match your frontend API calls
    path('admin/communications/messages/', CommunicationsViewSet.as_view({'get': 'messages'}), name='communications-messages'),
    path('admin/communications/send_message/', CommunicationsViewSet.as_view({'post': 'send_message'}), name='communications-send-message'),
    path('admin/communications/update_message/<int:pk>/', CommunicationsViewSet.as_view({'put': 'update_message'}), name='communications-update-message'),
    path('admin/communications/delete_message/<int:pk>/', CommunicationsViewSet.as_view({'delete': 'delete_message'}), name='communications-delete-message'),
    path('admin/communications/announcements/', CommunicationsViewSet.as_view({'get': 'announcements'}), name='communications-announcements'),
    path('admin/communications/create_announcement/', CommunicationsViewSet.as_view({'post': 'create_announcement'}), name='communications-create-announcement'),
    path('admin/communications/communication_stats/', CommunicationsViewSet.as_view({'get': 'communication_stats'}), name='communications-stats'),
    path('admin/communications/chatbot_stats/', CommunicationsViewSet.as_view({'get': 'chatbot_stats'}), name='chatbot-stats'),
    path('admin/communications/send_chat_message/', CommunicationsViewSet.as_view({'post': 'send_chat_message'}), name='send-chat-message'),
]