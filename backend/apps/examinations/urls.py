from django.urls import path
from .views import CourseListView, ExaminationListCreateView, ExaminationDetailView

urlpatterns = [
    path('courses/', CourseListView.as_view(), name='course-list'),
    path('examinations/', ExaminationListCreateView.as_view(), name='examination-list-create'),
    path('examinations/<int:pk>/', ExaminationDetailView.as_view(), name='examination-detail'),
]