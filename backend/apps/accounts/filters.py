import django_filters
from .models import User


class UserFilter(django_filters.FilterSet):
    """Custom filters for User model"""
    
    role = django_filters.ChoiceFilter(choices=User.ROLE_CHOICES)
    department = django_filters.CharFilter(lookup_expr='icontains')
    is_active = django_filters.BooleanFilter()
    is_verified = django_filters.BooleanFilter()
    date_joined_after = django_filters.DateFilter(field_name='date_joined', lookup_expr='gte')
    date_joined_before = django_filters.DateFilter(field_name='date_joined', lookup_expr='lte')
    
    class Meta:
        model = User
        fields = ['role', 'department', 'is_active', 'is_verified']