# Create students/permissions.py
from rest_framework import permissions

class IsStudentOwner(permissions.BasePermission):
    """
    Custom permission to only allow students to access their own data.
    """
    
    def has_permission(self, request, view):
        # Check if user is authenticated and has student profile
        if not request.user.is_authenticated:
            return False
        
        return hasattr(request.user, 'student_profile')
    
    def has_object_permission(self, request, view, obj):
        # Check if the object belongs to the requesting student
        if hasattr(obj, 'student'):
            return obj.student.user == request.user
        elif hasattr(obj, 'user'):
            return obj.user == request.user
        return False