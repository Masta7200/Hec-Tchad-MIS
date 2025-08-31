from rest_framework import generics, permissions

from apps.accounts import serializers
from .models import Examination
from .serializers import ExaminationSerializer
from apps.courses.models import Course
from apps.courses.serializers import serializers

class CourseListView(generics.ListAPIView):
    serializer_class = serializers
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Course.objects.filter(professor=self.request.user)

class ExaminationListCreateView(generics.ListCreateAPIView):
    serializer_class = ExaminationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Examination.objects.filter(course__professor=self.request.user)

    def perform_create(self, serializer):
        course_code = self.request.data.get('course')
        try:
            course = Course.objects.get(code=course_code, professor=self.request.user)
            serializer.save(course=course)
        except Course.DoesNotExist:
            raise serializers.ValidationError("You are not assigned to this course.")

class ExaminationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ExaminationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Examination.objects.filter(course__professor=self.request.user)