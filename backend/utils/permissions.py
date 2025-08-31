# utils/permissions.py
from rest_framework import permissions

class IsProfessor(permissions.BasePermission):
    """
    Permission class to check if user is a professor
    """
    def has_permission(self, request, view):
        return (
            request.user and 
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'professor'
        )

class IsAdminOrProfessor(permissions.BasePermission):
    """
    Permission class to check if user is admin or professor
    """
    def has_permission(self, request, view):
        return (
            request.user and 
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role in ['admin', 'professor']
        )

class IsProfessorOfCourse(permissions.BasePermission):
    """
    Permission class to check if professor owns the course
    """
    def has_object_permission(self, request, view, obj):
        # Check if the requesting user is the professor of this course
        return (
            request.user and 
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'professor' and
            obj.professor == request.user
        )

class IsProfessorOfStudent(permissions.BasePermission):
    """
    Permission class to check if professor teaches the student
    """
    def has_object_permission(self, request, view, obj):
        # Check if the requesting professor teaches this student
        from apps.courses.models import Course, Enrollment
        
        return (
            request.user and 
            request.user.is_authenticated and 
            hasattr(request.user, 'role') and 
            request.user.role == 'professor' and
            Enrollment.objects.filter(
                student=obj,
                course__professor=request.user,
                status='active'
            ).exists()
        )