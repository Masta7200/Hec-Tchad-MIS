# Add these to your accounts/permissions.py file

from rest_framework.permissions import BasePermission

class IsFinanceUser(BasePermission):
    """
    Permission class for finance users
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            request.user.role in ['FINANCE', 'ADMIN']
        )

class IsStudentUser(BasePermission):
    """
    Permission class for student users
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            request.user.role == 'STUDENT'
        )

class IsStudentOrFinanceUser(BasePermission):
    """
    Permission class for student or finance users
    """
    def has_permission(self, request, view):
        return bool(
            request.user and 
            request.user.is_authenticated and 
            request.user.role in ['STUDENT', 'FINANCE', 'ADMIN']
        )

class CanViewPayment(BasePermission):
    """
    Custom permission to check if user can view specific payment
    """
    def has_object_permission(self, request, view, obj):
        # Finance and admin users can view all payments
        if request.user.role in ['FINANCE', 'ADMIN']:
            return True
        
        # Students can only view their own payments
        if request.user.role == 'STUDENT':
            return obj.student_account.student == request.user
        
        return False

class CanModifyPayment(BasePermission):
    """
    Custom permission to check if user can modify payment
    """
    def has_object_permission(self, request, view, obj):
        # Only finance users can verify/modify payments
        if request.user.role in ['FINANCE', 'ADMIN']:
            return True
        
        # Students can only modify their own pending payments
        if request.user.role == 'STUDENT':
            return (
                obj.student_account.student == request.user and 
                obj.status in ['pending', 'failed']
            )
        
        return False