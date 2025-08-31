import django_filters
from .models import Course


class CourseFilter(django_filters.FilterSet):
    """Custom filters for Course model"""
    
    department = django_filters.CharFilter(lookup_expr='iexact')
    status = django_filters.ChoiceFilter(choices=Course.STATUS_CHOICES)
    credits = django_filters.NumberFilter()
    min_fee = django_filters.NumberFilter(field_name='tuition_fee', lookup_expr='gte')
    max_fee = django_filters.NumberFilter(field_name='tuition_fee', lookup_expr='lte')
    start_date_after = django_filters.DateFilter(field_name='start_date', lookup_expr='gte')
    start_date_before = django_filters.DateFilter(field_name='start_date', lookup_expr='lte')
    has_prerequisites = django_filters.BooleanFilter(field_name='prerequisites', lookup_expr='isnull', exclude=True)
    
    class Meta:
        model = Course
        fields = ['department', 'status', 'professor', 'semester', 'is_online', 'credits']