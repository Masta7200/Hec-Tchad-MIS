from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    MessageViewSet, AnnouncementViewSet, 
    MessageTemplateViewSet, ChatbotQueryViewSet,
    MessageStatisticsView  # <-- import your custom view

)

router = DefaultRouter()
router.register(r'messages', MessageViewSet, basename='messages')

router.register(r'announcements', AnnouncementViewSet, basename='announcements')
router.register(r'templates', MessageTemplateViewSet, basename='templates')
router.register(r'chatbot', ChatbotQueryViewSet, basename='chatbot')

app_name = 'communications'

urlpatterns = [
    path('', include(router.urls)),
    path('message_statistics/', MessageStatisticsView.as_view(), name='message-statistics'),  # <-- add this line
]