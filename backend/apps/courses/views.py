from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.db.models import Q, Count, Sum, Avg, F
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from datetime import timedelta
import csv
import io

from .models import Course, CourseSchedule, CourseEnrollment
from .serializers import (
    CourseListSerializer, CourseDetailSerializer,
    CourseCreateSerializer, CourseUpdateSerializer,
    CourseDuplicateSerializer, CourseEnrollmentSerializer,
    CourseStatisticsSerializer, BulkEnrollmentSerializer,
    CourseScheduleSerializer
)
from apps.accounts.models import User
from rest_framework.views import APIView


class CourseManagementViewSet(viewsets.ModelViewSet):
    """Course Management API endpoints"""
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['department', 'status', 'professor', 'semester', 'is_online']
    search_fields = ['course_code', 'course_name', 'description', 'professor__first_name', 'professor__last_name']
    ordering_fields = ['course_code', 'course_name', 'start_date', 'enrolled_students', 'rating']
    ordering = ['-created_at']
    
    def get_queryset(self):
        queryset = Course.objects.select_related('professor').prefetch_related('schedules', 'prerequisites')
        
        # Filter by department
        department = self.request.query_params.get('department', None)
        if department and department != 'all':
            queryset = queryset.filter(department=department)
        
        # Filter by status
        status = self.request.query_params.get('status', None)
        if status and status != 'all':
            queryset = queryset.filter(status=status.upper())
        
        # Filter by professor
        professor_id = self.request.query_params.get('professor', None)
        if professor_id:
            queryset = queryset.filter(professor__user_id=professor_id)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date', None)
        end_date = self.request.query_params.get('end_date', None)
        if start_date:
            queryset = queryset.filter(start_date__gte=start_date)
        if end_date:
            queryset = queryset.filter(end_date__lte=end_date)
        
        # Filter by enrollment status
        enrollment_status = self.request.query_params.get('enrollment_status', None)
        if enrollment_status == 'available':
            queryset = queryset.filter(enrolled_students__lt=F('max_students'))
        elif enrollment_status == 'full':
            queryset = queryset.filter(enrolled_students__gte=F('max_students'))
        
        return queryset
    
    def get_serializer_class(self):
        if self.action == 'list':
            return CourseListSerializer
        elif self.action == 'create':
            return CourseCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return CourseUpdateSerializer
        return CourseDetailSerializer
    
    def get_permissions(self):
        # Only admins and professors can create, update, or delete courses
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [permissions.IsAuthenticated(), IsAdminOrProfessor()]
        return super().get_permissions()
    
    @action(detail=True, methods=['post'])
    def duplicate(self, request, pk=None):
        """Duplicate a course"""
        course = self.get_object()
        serializer = CourseDuplicateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Create duplicate course
        new_course = Course.objects.create(
            course_code=serializer.validated_data['new_course_code'],
            course_name=serializer.validated_data['new_course_name'],
            description=course.description,
            department=course.department,
            credits=course.credits,
            professor=course.professor,
            max_students=course.max_students,
            semester=course.semester,
            academic_year=course.academic_year,
            start_date=course.start_date,
            end_date=course.end_date,
            tuition_fee=course.tuition_fee,
            is_online=course.is_online,
            created_by=request.user
        )
        
        # Copy prerequisites if requested
        if serializer.validated_data['copy_prerequisites']:
            new_course.prerequisites.set(course.prerequisites.all())
        
        # Copy schedules if requested
        if serializer.validated_data['copy_schedules']:
            for schedule in course.schedules.all():
                CourseSchedule.objects.create(
                    course=new_course,
                    day=schedule.day,
                    start_time=schedule.start_time,
                    end_time=schedule.end_time,
                    room=schedule.room
                )
        
        return Response(
            CourseDetailSerializer(new_course).data,
            status=status.HTTP_201_CREATED
        )
    
    @action(detail=True, methods=['post'])
    def enroll_students(self, request, pk=None):
        """Enroll students in a course"""
        course = self.get_object()
        student_ids = request.data.get('student_ids', [])
        
        if not student_ids:
            return Response(
                {'error': 'No students provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check available seats
        available_seats = course.max_students - course.enrolled_students
        if len(student_ids) > available_seats:
            return Response(
                {'error': f'Only {available_seats} seats available'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        enrolled_count = 0
        errors = []
        
        for student_id in student_ids:
            try:
                student = User.objects.get(user_id=student_id, role='STUDENT')
                
                # Check if already enrolled
                if CourseEnrollment.objects.filter(course=course, student=student).exists():
                    errors.append(f"{student_id}: Already enrolled")
                    continue
                
                # Create enrollment
                CourseEnrollment.objects.create(
                    course=course,
                    student=student
                )
                enrolled_count += 1
                
            except User.DoesNotExist:
                errors.append(f"{student_id}: Student not found")
        
        # Update enrolled count
        course.enrolled_students = course.enrollments.filter(status='ENROLLED').count()
        course.save()
        
        return Response({
            'message': f'{enrolled_count} students enrolled successfully',
            'errors': errors
        })
    
    @action(detail=True, methods=['get'])
    def students(self, request, pk=None):
        """Get enrolled students for a course"""
        course = self.get_object()
        enrollments = course.enrollments.select_related('student')
        
        # Filter by status if provided
        status = request.query_params.get('status', None)
        if status:
            enrollments = enrollments.filter(status=status.upper())
        
        serializer = CourseEnrollmentSerializer(enrollments, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def update_schedule(self, request, pk=None):
        """Update course schedule"""
        course = self.get_object()
        schedules_data = request.data.get('schedules', [])
        
        # Delete existing schedules
        course.schedules.all().delete()
        
        # Create new schedules
        for schedule_data in schedules_data:
            serializer = CourseScheduleSerializer(data=schedule_data)
            serializer.is_valid(raise_exception=True)
            serializer.save(course=course)
        
        return Response({'message': 'Schedule updated successfully'})
    
    @action(detail=False, methods=['get'])
    def statistics(self, request):
        """Get course statistics"""
        queryset = self.get_queryset()
        
        stats = {
            'total_courses': queryset.count(),
            'active_courses': queryset.filter(status='ACTIVE').count(),
            'total_students': CourseEnrollment.objects.filter(
                course__in=queryset,
                status='ENROLLED'
            ).count(),
            'total_revenue': queryset.aggregate(
                total=Sum(F('enrolled_students') * F('tuition_fee'))
            )['total'] or 0,
            'average_rating': queryset.aggregate(avg=Avg('rating'))['avg'] or 0,
            'courses_by_department': dict(
                queryset.values('department').annotate(
                    count=Count('id')
                ).values_list('department', 'count')
            ),
            'enrollment_trends': self._get_enrollment_trends(),
            'popular_courses': self._get_popular_courses()
        }
        
        serializer = CourseStatisticsSerializer(stats)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def departments(self, request):
        """Get list of all departments"""
        departments = Course.objects.values_list('department', flat=True).distinct()
        return Response(sorted(departments))
    
    @action(detail=False, methods=['get'])
    def professors(self, request):
        """Get list of professors"""
        professors = User.objects.filter(role='PROFESSOR').values(
            'user_id', 'first_name', 'last_name', 'email', 'department'
        )
        return Response(professors)
    
    @action(detail=False, methods=['get'])
    def export(self, request):
        """Export courses to CSV"""
        queryset = self.filter_queryset(self.get_queryset())
        
        response = Response(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="courses_export.csv"'
        
        writer = csv.writer(response)
        writer.writerow([
            'Course Code', 'Course Name', 'Department', 'Professor',
            'Credits', 'Max Students', 'Enrolled', 'Status',
            'Start Date', 'End Date', 'Tuition Fee', 'Rating'
        ])
        
        for course in queryset:
            writer.writerow([
                course.course_code,
                course.course_name,
                course.department,
                course.professor.get_full_name() if course.professor else 'N/A',
                course.credits,
                course.max_students,
                course.enrolled_students,
                course.status,
                course.start_date.strftime('%Y-%m-%d'),
                course.end_date.strftime('%Y-%m-%d'),
                str(course.tuition_fee),
                course.rating
            ])
        
        return response
    
    @action(detail=False, methods=['post'])
    def bulk_update_status(self, request):
        """Bulk update course status"""
        course_ids = request.data.get('course_ids', [])
        new_status = request.data.get('status', '').upper()
        
        if not course_ids:
            return Response(
                {'error': 'No courses provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if new_status not in ['ACTIVE', 'INACTIVE', 'COMPLETED', 'ARCHIVED']:
            return Response(
                {'error': 'Invalid status'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        updated = Course.objects.filter(id__in=course_ids).update(status=new_status)
        
        return Response({
            'message': f'{updated} courses updated successfully'
        })
    
    def _get_enrollment_trends(self):
        """Get enrollment trends for last 6 months"""
        trends = []
        for i in range(6):
            date = timezone.now().date() - timedelta(days=30 * i)
            count = CourseEnrollment.objects.filter(
                enrollment_date__year=date.year,
                enrollment_date__month=date.month
            ).count()
            trends.append({
                'month': date.strftime('%B %Y'),
                'enrollments': count
            })
        return list(reversed(trends))
    
    def _get_popular_courses(self):
        """Get top 5 popular courses by enrollment"""
        return list(
            Course.objects.filter(status='ACTIVE')
            .order_by('-enrolled_students')[:5]
            .values('course_code', 'course_name', 'enrolled_students', 'rating')
        )


class IsAdminOrProfessor(permissions.BasePermission):
    """Permission to allow only admins and professors"""
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated and request.user.role in ['ADMIN', 'PROFESSOR']
    
    def has_object_permission(self, request, view, obj):
        # Professors can only edit their own courses
        if request.user.role == 'PROFESSOR':
            return obj.professor == request.user
        return request.user.role == 'ADMIN'


class CourseEnrollmentListView(APIView):
    def get(self, request):
        enrollments = CourseEnrollment.objects.all()
        serializer = CourseEnrollmentSerializer(enrollments, many=True)
        return Response(serializer.data)
