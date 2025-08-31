from rest_framework import permissions


class IsAdminUser(permissions.BasePermission):
    """Allow access only to admin users"""
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role == 'ADMIN'


class IsOwnerOrAdmin(permissions.BasePermission):
    """Allow access to owner or admin"""
    
    def has_object_permission(self, request, view, obj):
        return request.user.role == 'ADMIN' or obj.user == request.user

