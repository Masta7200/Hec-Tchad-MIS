from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Q, Avg, Count, Sum
from django.db.models.functions import TruncDate
from django.http import HttpResponse
from datetime import datetime, timedelta
import json

# Import models from other apps
try:
    from apps.courses.models import Course, Assignment, CourseEnrollment, AssignmentSubmission, CourseSchedule
except ImportError:
    Course = None
    Assignment = None
    CourseEnrollment = None
    AssignmentSubmission = None
    CourseSchedule = None

try:
    from apps.communications.models import Message
except ImportError:
    Message = None

from apps.accounts.models import User

# Import models from students app (if any) - make them optional
try:
    from .models import (
        Payment, FinancialAid, Notification, StudentActivity
    )
except ImportError:
    Payment = None
    FinancialAid = None
    Notification = None
    StudentActivity = None

# Import serializers - create basic ones if they don't exist
try:
    from .serializers import *
except ImportError:
    # Create basic serializers if they don't exist
    from rest_framework import serializers
    
    class UserSerializer(serializers.ModelSerializer):
        class Meta:
            model = User
            fields = ['id', 'username', 'first_name', 'last_name', 'email', 
                     'phone', 'address', 'date_of_birth', 'department', 
                     'year_of_study', 'profile_picture', 'role', 'date_joined']
            read_only_fields = ['id', 'username', 'role', 'date_joined']
    
    class CourseSerializer(serializers.ModelSerializer):
        class Meta:
            model = Course if Course else User  # Fallback to User if Course doesn't exist
            fields = '__all__'
    
    class AssignmentSerializer(serializers.ModelSerializer):
        class Meta:
            model = Assignment if Assignment else User  # Fallback
            fields = '__all__'

try:
    from .utils import ChatbotEngine
except ImportError:
    class ChatbotEngine:
        def process_message(self, message, user=None):
            return f"I received your message: {message}. The chatbot system is being set up."


class StudentViewSet(viewsets.ModelViewSet):
    """Student profile management viewset"""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]  # This will be overridden per action
    
    def get_queryset(self):
        """Return only the current user if they are a student"""
        return User.objects.filter(id=self.request.user.id, role='STUDENT')
    
    def get_object(self):
        """Return the current user if they're a student"""
        user = self.request.user
        if user.role != 'STUDENT':
            return None
        return user
    
    @action(detail=False, methods=['get'], url_path='profile')
    def profile(self, request):
        """Get current student profile"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Calculate additional stats
            active_courses_count = 0
            current_gpa = None
            total_credits = 0
            
            # Try to get course enrollments if the model exists
            if CourseEnrollment:
                try:
                    enrollments = CourseEnrollment.objects.filter(
                        student=user, 
                        status__in=['ENROLLED', 'ACTIVE']
                    )
                    active_courses_count = enrollments.count()
                except:
                    pass
            
            # Try to calculate GPA if we have grades
            try:
                # This is just an example - adjust based on your actual grade system
                if hasattr(user, 'gpa'):
                    current_gpa = user.gpa
                elif CourseEnrollment:
                    # Calculate from enrollments if available
                    enrollments_with_grades = CourseEnrollment.objects.filter(
                        student=user,
                        final_grade__isnull=False
                    )
                    if enrollments_with_grades.exists():
                        # Simple GPA calculation - adjust based on your grading system
                        total_points = 0
                        total_courses = 0
                        for enrollment in enrollments_with_grades:
                            if hasattr(enrollment, 'grade_points'):
                                total_points += enrollment.grade_points
                                total_courses += 1
                        if total_courses > 0:
                            current_gpa = round(total_points / total_courses, 2)
            except:
                pass
            
            # Prepare profile data
            profile_data = {
                'id': user.id,
                'first_name': user.first_name or '',
                'last_name': user.last_name or '',
                'email': user.email or '',
                'phone': getattr(user, 'phone_number', '') or '',
                'address': getattr(user, 'address', '') or '',
                'date_of_birth': getattr(user, 'date_of_birth', None),
                'student_id': getattr(user, 'user_id', f'HEC{user.id:06d}'),
                'department': getattr(user, 'department', '') or '',
                'year_of_study': getattr(user, 'year_of_study', '') or '',
                'enrollment_date': getattr(user, 'enrollment_date', user.date_joined),
                'profile_picture': user.profile_picture.url if user.profile_picture else None,
                'gpa': current_gpa,
                'active_courses_count': active_courses_count,
                'total_credits': total_credits,
                'current_semester': getattr(user, 'current_semester', '') or '',
                'academic_year': getattr(user, 'academic_year', '') or '',
                'status': getattr(user, 'status', 'active'),
                'created_at': user.date_joined,
                'updated_at': getattr(user, 'updated_at', user.date_joined)
            }
            
            return Response({
                'success': True,
                'data': profile_data
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in profile endpoint: {str(e)}")  # For debugging
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to fetch student profile'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['put', 'patch'], url_path='profile/update')
    def update_profile(self, request):
        """Update student profile - accepts both JSON and form data"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Handle both JSON and form data
            if request.content_type and 'application/json' in request.content_type:
                data = request.data
            else:
                data = request.data
            
            # Update user fields that exist in the User model
            updateable_fields = [
                'first_name', 'last_name', 'email', 'phone', 'address', 
                'date_of_birth', 'department', 'year_of_study', 
                'current_semester', 'academic_year'
            ]
            
            updated_fields = []
            for field in updateable_fields:
                if field in data and data[field] is not None:
                    # Convert empty strings to None for date fields
                    value = data[field]
                    if field == 'date_of_birth' and value == '':
                        value = None
                    
                    if hasattr(user, field):
                        setattr(user, field, value)
                        updated_fields.append(field)
            
            user.save()
            
            return Response({
                'success': True,
                'message': 'Profile updated successfully',
                'updated_fields': updated_fields,
                'data': {
                    'id': user.id,
                    'first_name': user.first_name,
                    'last_name': user.last_name,
                    'email': user.email,
                    'phone': getattr(user, 'phone', ''),
                    'address': getattr(user, 'address', ''),
                    'date_of_birth': getattr(user, 'date_of_birth', None),
                    'department': getattr(user, 'department', ''),
                    'year_of_study': getattr(user, 'year_of_study', ''),
                    'student_id': getattr(user, 'student_id', f'HEC{user.id:06d}')
                }
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in update_profile endpoint: {str(e)}")  # For debugging
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to update profile'
            }, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['post'], url_path='profile/picture')
    def upload_profile_picture(self, request):
        """Upload profile picture"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if 'profile_picture' not in request.FILES:
                return Response({
                    'success': False,
                    'message': 'No image file provided'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            image_file = request.FILES['profile_picture']
            
            # Validate file type
            allowed_types = ['image/jpeg', 'image/png', 'image/jpg']
            if hasattr(image_file, 'content_type') and image_file.content_type not in allowed_types:
                return Response({
                    'success': False,
                    'message': 'Invalid file type. Only JPEG and PNG are allowed.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Validate file size (5MB limit)
            if image_file.size > 5 * 1024 * 1024:
                return Response({
                    'success': False,
                    'message': 'File size too large. Maximum size is 5MB.'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if user model has profile_picture field
            if hasattr(user, 'profile_picture'):
                user.profile_picture = image_file
                user.save()
                
                return Response({
                    'success': True,
                    'message': 'Profile picture uploaded successfully',
                    'data': {
                        'profile_picture': user.profile_picture.url if user.profile_picture else None
                    }
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'success': False,
                    'message': 'Profile picture field not available in user model'
                }, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            print(f"Error in upload_profile_picture endpoint: {str(e)}")  # For debugging
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to upload profile picture'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'], url_path='courses/enrolled')
    def get_enrolled_courses(self, request):
        """Get enrolled courses for current student"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if not CourseEnrollment or not Course:
                # Return mock data if models don't exist
                return Response([
                    {
                        'id': 1,
                        'code': 'CS301',
                        'name': 'Data Structures & Algorithms',
                        'professor': 'Dr. Smith',
                        'credits': 3,
                        'semester': 'Fall 2024',
                        'schedule': 'Mon, Wed, Fri 09:00-10:30',
                        'room': 'Room A101',
                        'progress': 75,
                        'grade': 'A-',
                        'status': 'ENROLLED',
                        'assignments': 8,
                        'completedAssignments': 6,
                        'nextClass': timezone.now().isoformat(),
                        'description': 'Advanced concepts in data structures and algorithm design.',
                        'enrollment_date': timezone.now().isoformat()
                    }
                ])
            
            # Get real enrolled courses from database
            enrollments = CourseEnrollment.objects.filter(
                student=user,
                status='ENROLLED'
            ).select_related('course', 'course__professor')
            
            enrolled_courses = []
            for enrollment in enrollments:
                course = enrollment.course
                
                # Get course schedule
                schedules = []
                if CourseSchedule:
                    schedules = CourseSchedule.objects.filter(course=course)
                
                schedule_text = ', '.join([
                    f"{s.get_day_display()} {s.start_time.strftime('%H:%M')}-{s.end_time.strftime('%H:%M')}"
                    for s in schedules
                ]) if schedules else 'TBA'
                
                # Get room from first schedule
                room = schedules[0].room if schedules else 'TBA'
                
                # Count assignments
                total_assignments = 0
                completed_assignments = 0
                if Assignment and AssignmentSubmission:
                    total_assignments = Assignment.objects.filter(course=course, is_published=True).count()
                    completed_assignments = AssignmentSubmission.objects.filter(
                        assignment__course=course,
                        student=user
                    ).count()
                
                # Calculate progress percentage
                progress = 0
                if hasattr(enrollment, 'progress') and hasattr(enrollment.progress, 'completion_percentage'):
                    progress = enrollment.progress.completion_percentage
                elif total_assignments > 0:
                    progress = (completed_assignments / total_assignments) * 100
                
                enrolled_courses.append({
                    'id': course.id,
                    'code': course.course_code,
                    'name': course.course_name,
                    'professor': course.professor.get_full_name() if course.professor else 'TBA',
                    'credits': course.credits,
                    'semester': f"{course.get_semester_display()} {course.academic_year}",
                    'schedule': schedule_text,
                    'room': room,
                    'progress': int(progress),
                    'grade': enrollment.overall_grade or 'N/A',
                    'status': enrollment.status,
                    'assignments': total_assignments,
                    'completedAssignments': completed_assignments,
                    'nextClass': timezone.now().isoformat(),  # You can improve this with actual schedule
                    'description': course.description,
                    'enrollment_date': enrollment.enrollment_date.isoformat()
                })
            
            return Response(enrolled_courses, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in get_enrolled_courses: {str(e)}")
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to fetch enrolled courses'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='courses/available')
    def get_available_courses(self, request):
        """Get available courses for enrollment"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if not CourseEnrollment or not Course:
                # Return mock data if models don't exist
                return Response([
                    {
                        'id': 4,
                        'code': 'CS401',
                        'name': 'Machine Learning',
                        'professor': 'Dr. Anderson',
                        'credits': 3,
                        'semester': 'Spring 2024',
                        'schedule': 'Mon, Wed 16:00-17:30',
                        'room': 'Lab C301',
                        'capacity': 30,
                        'enrolled': 25,
                        'prerequisites': ['CS301', 'MATH201'],
                        'rating': 4.8,
                        'difficulty': 'Advanced',
                        'description': 'Introduction to machine learning algorithms and applications.',
                        'tuition_fee': 150000
                    }
                ])
            
            # Get courses that are active and student is not already enrolled in
            enrolled_course_ids = CourseEnrollment.objects.filter(
                student=user,
                status__in=['ENROLLED', 'COMPLETED']
            ).values_list('course_id', flat=True)
            
            available_courses = Course.objects.filter(
                status='ACTIVE'
            ).exclude(id__in=enrolled_course_ids).select_related('professor')
            
            course_list = []
            for course in available_courses:
                # Get course schedule
                schedules = []
                if CourseSchedule:
                    schedules = CourseSchedule.objects.filter(course=course)
                
                schedule_text = ', '.join([
                    f"{s.get_day_display()} {s.start_time.strftime('%H:%M')}-{s.end_time.strftime('%H:%M')}"
                    for s in schedules
                ]) if schedules else 'TBA'
                
                # Get room from first schedule
                room = schedules[0].room if schedules else 'TBA'
                
                # Get prerequisites
                prerequisites = list(course.prerequisites.values_list('course_code', flat=True))
                
                # Determine difficulty level
                difficulty = 'Intermediate'
                course_code = course.course_code.upper()
                if any(num in course_code for num in ['100', '101', '102']):
                    difficulty = 'Beginner'
                elif any(num in course_code for num in ['400', '401', '402', '500']):
                    difficulty = 'Advanced'
                
                course_list.append({
                    'id': course.id,
                    'code': course.course_code,
                    'name': course.course_name,
                    'professor': course.professor.get_full_name() if course.professor else 'TBA',
                    'credits': course.credits,
                    'semester': f"{course.get_semester_display()} {course.academic_year}",
                    'schedule': schedule_text,
                    'room': room,
                    'capacity': course.max_students,
                    'enrolled': course.enrolled_students,
                    'prerequisites': prerequisites,
                    'rating': course.rating,
                    'difficulty': difficulty,
                    'description': course.description,
                    'tuition_fee': float(course.tuition_fee)
                })
            
            return Response(course_list, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in get_available_courses: {str(e)}")
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to fetch available courses'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='courses/recommendations')
    def get_course_recommendations(self, request):
        """Get AI-powered course recommendations"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if not CourseEnrollment or not Course:
                # Return mock data if models don't exist
                return Response([
                    {
                        'id': 7,
                        'code': 'CS350',
                        'name': 'Database Systems',
                        'professor': 'Prof. Davis',
                        'credits': 3,
                        'semester': 'Spring 2024',
                        'schedule': 'Tue, Thu 10:00-11:30',
                        'room': 'Room A205',
                        'matchScore': 95,
                        'reason': 'Based on your excellent performance in Data Structures',
                        'prerequisites': ['CS301'],
                        'rating': 4.5,
                        'description': 'Comprehensive study of database design and management systems.'
                    }
                ])
            
            # Get student's completed courses and grades
            completed_enrollments = CourseEnrollment.objects.filter(
                student=user,
                status__in=['ENROLLED', 'COMPLETED'],
                overall_grade__isnull=False
            ).select_related('course')
            
            # Get available courses
            enrolled_course_ids = CourseEnrollment.objects.filter(
                student=user,
                status__in=['ENROLLED', 'COMPLETED']
            ).values_list('course_id', flat=True)
            
            available_courses = Course.objects.filter(
                status='ACTIVE'
            ).exclude(id__in=enrolled_course_ids).select_related('professor')
            
            recommendations = []
            
            # Simple AI logic: recommend courses based on department and grades
            student_departments = set()
            avg_grade = 0
            total_courses = 0
            
            for enrollment in completed_enrollments:
                if enrollment.course.department:
                    student_departments.add(enrollment.course.department)
                if enrollment.overall_grade:
                    avg_grade += enrollment.overall_grade
                    total_courses += 1
            
            if total_courses > 0:
                avg_grade = avg_grade / total_courses
            
            for course in available_courses[:5]:  # Limit to top 5 recommendations
                # Calculate match score based on department and student performance
                match_score = 70  # Base score
                
                if course.department in student_departments:
                    match_score += 20
                
                if avg_grade >= 85:
                    match_score += 10
                elif avg_grade >= 75:
                    match_score += 5
                
                # Generate reason
                reason = "Good match for your academic profile"
                if course.department in student_departments:
                    reason = f"Based on your success in {course.department} courses"
                if avg_grade >= 85:
                    reason += " and excellent academic performance"
                
                # Get course schedule
                schedules = []
                if CourseSchedule:
                    schedules = CourseSchedule.objects.filter(course=course)
                
                schedule_text = ', '.join([
                    f"{s.get_day_display()} {s.start_time.strftime('%H:%M')}-{s.end_time.strftime('%H:%M')}"
                    for s in schedules
                ]) if schedules else 'TBA'
                
                room = schedules[0].room if schedules else 'TBA'
                prerequisites = list(course.prerequisites.values_list('course_code', flat=True))
                
                recommendations.append({
                    'id': course.id,
                    'code': course.course_code,
                    'name': course.course_name,
                    'professor': course.professor.get_full_name() if course.professor else 'TBA',
                    'credits': course.credits,
                    'semester': f"{course.get_semester_display()} {course.academic_year}",
                    'schedule': schedule_text,
                    'room': room,
                    'matchScore': min(match_score, 99),  # Cap at 99%
                    'reason': reason,
                    'prerequisites': prerequisites,
                    'rating': course.rating,
                    'description': course.description
                })
            
            # Sort by match score
            recommendations.sort(key=lambda x: x['matchScore'], reverse=True)
            
            return Response(recommendations, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in get_course_recommendations: {str(e)}")
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to fetch course recommendations'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['post'], url_path='courses/(?P<course_id>[^/.]+)/enroll')
    def enroll_in_course(self, request, course_id=None):
        """Enroll student in a course"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if not CourseEnrollment or not Course:
                # Mock response if models don't exist
                return Response({
                    'success': True,
                    'message': f'Successfully enrolled in course {course_id} (Mock)',
                    'enrollment_id': f'ENR{course_id}001'
                })
            
            # Get the course
            try:
                course = Course.objects.get(id=course_id, status='ACTIVE')
            except Course.DoesNotExist:
                return Response({
                    'success': False,
                    'message': 'Course not found or not available'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Check if already enrolled
            existing_enrollment = CourseEnrollment.objects.filter(
                student=user,
                course=course,
                status__in=['ENROLLED']
            ).first()
            
            if existing_enrollment:
                return Response({
                    'success': False,
                    'message': 'You are already enrolled in this course'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check capacity
            if course.enrolled_students >= course.max_students:
                return Response({
                    'success': False,
                    'message': 'Course is at full capacity'
                }, status=status.HTTP_400_BAD_REQUEST)
            
            # Check prerequisites (simple check)
            prerequisites = course.prerequisites.all()
            if prerequisites.exists():
                completed_courses = CourseEnrollment.objects.filter(
                    student=user,
                    status='COMPLETED',
                    course__in=prerequisites
                ).values_list('course_id', flat=True)
                
                missing_prereqs = prerequisites.exclude(id__in=completed_courses)
                if missing_prereqs.exists():
                    missing_codes = list(missing_prereqs.values_list('course_code', flat=True))
                    return Response({
                        'success': False,
                        'message': f'Missing prerequisites: {", ".join(missing_codes)}'
                    }, status=status.HTTP_400_BAD_REQUEST)
            
            # Create enrollment
            enrollment = CourseEnrollment.objects.create(
                student=user,
                course=course,
                status='ENROLLED'
            )
            
            # Update course enrolled students count
            course.enrolled_students += 1
            course.save()
            
            return Response({
                'success': True,
                'message': f'Successfully enrolled in {course.course_name}',
                'enrollment_id': enrollment.id,
                'course': {
                    'id': course.id,
                    'code': course.course_code,
                    'name': course.course_name,
                    'professor': course.professor.get_full_name() if course.professor else 'TBA'
                }
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            print(f"Error in enroll_in_course: {str(e)}")
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to enroll in course'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['delete'], url_path='courses/(?P<course_id>[^/.]+)/drop')
    def drop_course(self, request, course_id=None):
        """Drop a course"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            if not CourseEnrollment or not Course:
                # Mock response if models don't exist
                return Response({
                    'success': True,
                    'message': f'Successfully dropped course {course_id} (Mock)'
                })
            
            # Find the enrollment
            try:
                enrollment = CourseEnrollment.objects.get(
                    student=user,
                    course_id=course_id,
                    status='ENROLLED'
                )
            except CourseEnrollment.DoesNotExist:
                return Response({
                    'success': False,
                    'message': 'You are not enrolled in this course'
                }, status=status.HTTP_404_NOT_FOUND)
            
            # Update enrollment status to dropped
            enrollment.status = 'DROPPED'
            enrollment.save()
            
            # Update course enrolled students count
            course = enrollment.course
            course.enrolled_students = max(0, course.enrolled_students - 1)
            course.save()
            
            return Response({
                'success': True,
                'message': f'Successfully dropped {course.course_name}'
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in drop_course: {str(e)}")
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to drop course'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'], url_path='grades')
    def grades(self, request):
        """Get student grades"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            semester = request.query_params.get('semester', None)
            
            # Mock grades data - replace with real implementation
            grades_data = [
                {
                    'course_code': 'CS301',
                    'course_name': 'Data Structures',
                    'semester': 'Fall 2024',
                    'credits': 3,
                    'grade': 'A',
                    'points': 4.0,
                    'percentage': 92
                },
                {
                    'course_code': 'MATH201',
                    'course_name': 'Calculus II',
                    'semester': 'Fall 2024',
                    'credits': 4,
                    'grade': 'B+',
                    'points': 3.3,
                    'percentage': 87
                }
            ]
            
            return Response({
                'success': True,
                'data': grades_data
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'], url_path='transcript')
    def transcript(self, request):
        """Get student transcript"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Mock transcript data
            transcript_data = {
                'student_info': {
                    'name': f"{user.first_name} {user.last_name}",
                    'student_id': getattr(user, 'student_id', f'HEC{user.id:06d}'),
                    'department': getattr(user, 'department', ''),
                    'enrollment_date': getattr(user, 'enrollment_date', user.date_joined)
                },
                'semesters': [
                    {
                        'semester': 'Fall 2024',
                        'courses': [
                            {
                                'course_code': 'CS301',
                                'course_name': 'Data Structures',
                                'credits': 3,
                                'grade': 'A',
                                'points': 4.0
                            }
                        ],
                        'gpa': 3.75,
                        'credits_earned': 15
                    }
                ],
                'cumulative_gpa': 3.75,
                'total_credits': 45
            }
            
            return Response({
                'success': True,
                'data': transcript_data
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'], url_path='attendance')
    def attendance(self, request):
        """Get student attendance report"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            course_id = request.query_params.get('course_id', None)
            
            # Mock attendance data
            attendance_data = [
                {
                    'course_code': 'CS301',
                    'course_name': 'Data Structures',
                    'total_classes': 30,
                    'attended_classes': 28,
                    'attendance_percentage': 93.3,
                    'status': 'Good'
                },
                {
                    'course_code': 'MATH201',
                    'course_name': 'Calculus II',
                    'total_classes': 32,
                    'attended_classes': 30,
                    'attendance_percentage': 93.8,
                    'status': 'Good'
                }
            ]
            
            return Response({
                'success': True,
                'data': attendance_data
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=False, methods=['get'], url_path='library/resources')
    def library_resources(self, request):
        """Get library resources"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            query = request.query_params.get('search', '')
            category = request.query_params.get('category', '')
            
            # Mock library resources
            resources = [
                {
                    'id': 1,
                    'title': 'Introduction to Algorithms',
                    'author': 'Thomas H. Cormen',
                    'category': 'Computer Science',
                    'type': 'Book',
                    'format': 'PDF',
                    'available': True
                },
                {
                    'id': 2,
                    'title': 'Calculus: Early Transcendentals',
                    'author': 'James Stewart',
                    'category': 'Mathematics',
                    'type': 'Book',
                    'format': 'PDF',
                    'available': True
                }
            ]
            
            return Response({
                'success': True,
                'data': resources
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    
    @action(detail=True, methods=['get'], url_path='library/resources/(?P<resource_id>[^/.]+)/download')
    def download_resource(self, request, pk=None, resource_id=None):
        """Download library resource"""
        try:
            user = self.get_object()
            if not user:
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            # Mock download response
            return Response({
                'success': True,
                'message': 'Download feature coming soon',
                'download_url': f'/media/library/resource_{resource_id}.pdf'
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response({
                'success': False,
                'error': str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='dashboard')
    def dashboard(self, request):
        """Get dashboard data"""
        try:
            user = self.request.user
            
            # Check if user is a student
            if user.role != 'STUDENT':
                return Response({
                    'error': 'User is not a student',
                    'success': False
                }, status=status.HTTP_403_FORBIDDEN)
            
            period = request.query_params.get('period', 'week')
            
            # Calculate date range
            now = timezone.now()
            if period == 'day':
                start_date = now.replace(hour=0, minute=0, second=0, microsecond=0)
            elif period == 'week':
                start_date = now - timedelta(days=7)
            elif period == 'month':
                start_date = now - timedelta(days=30)
            else:  # year
                start_date = now - timedelta(days=365)
            
            # Initialize dashboard data with defaults
            dashboard_data = {
                'total_courses': 0,
                'completed_assignments': 0,
                'pending_payments': 0,
                'current_gpa': None,
                'performance_data': [],
                'grade_distribution': [],
                'recent_activities': [],
                'upcoming_classes': []
            }
            
            # Try to get real data if models exist
            try:
                if CourseEnrollment:
                    enrollments = CourseEnrollment.objects.filter(
                        student=user,
                        status__in=['ENROLLED', 'ACTIVE']
                    ).select_related('course') if hasattr(CourseEnrollment, 'objects') else []
                    
                    dashboard_data['total_courses'] = len(enrollments) if hasattr(enrollments, '__len__') else enrollments.count()
                
                if AssignmentSubmission:
                    completed_assignments = AssignmentSubmission.objects.filter(
                        student=user,
                        status__in=['submitted', 'graded'],
                        submitted_at__gte=start_date
                    ).count() if hasattr(AssignmentSubmission, 'objects') else 0
                    dashboard_data['completed_assignments'] = completed_assignments
                
                if Payment:
                    pending_payments = Payment.objects.filter(
                        student=user,
                        status='pending',
                        due_date__gte=now
                    ).count() if hasattr(Payment, 'objects') else 0
                    dashboard_data['pending_payments'] = pending_payments
                
            except Exception as e:
                print(f"Error getting real dashboard data: {e}")
                # Use mock data if real data fails
                pass
            
            # Add some mock data if no real data is available
            if dashboard_data['total_courses'] == 0:
                dashboard_data.update({
                    'total_courses': 5,
                    'completed_assignments': 12,
                    'pending_payments': 1,
                    'current_gpa': 3.75,
                    'performance_data': [
                        {'course': 'CS301', 'grade': 88},
                        {'course': 'MATH201', 'grade': 92},
                        {'course': 'PHYS101', 'grade': 85},
                    ],
                    'grade_distribution': [
                        {'grade': 'A', 'count': 3, 'percentage': 60},
                        {'grade': 'B', 'count': 1, 'percentage': 20},
                        {'grade': 'C', 'count': 1, 'percentage': 20},
                    ],
                    'recent_activities': [
                        {
                            'id': 1,
                            'type': 'assignment_submit',
                            'description': 'Submitted Math Assignment 3',
                            'course': 'Mathematics 101',
                            'date': now.strftime('%Y-%m-%d %H:%M'),
                            'status': 'completed'
                        }
                    ],
                    'upcoming_classes': [
                        {
                            'id': 1,
                            'course': 'CS301',
                            'course_name': 'Data Structures',
                            'time': '09:00',
                            'room': 'Room A101',
                            'professor': 'Dr. Smith',
                            'date': 'Today'
                        }
                    ]
                })
            
            return Response(dashboard_data, status=status.HTTP_200_OK)
            
        except Exception as e:
            print(f"Error in dashboard endpoint: {str(e)}")  # For debugging
            return Response({
                'success': False,
                'error': str(e),
                'message': 'Failed to fetch dashboard data'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# Keep your other viewsets as they are, but make them safer
class CourseViewSet(viewsets.ReadOnlyModelViewSet):
    """Course management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        if Course:
            return Course.objects.filter(status='ACTIVE')
        return User.objects.none()  # Return empty queryset if Course model doesn't exist
    
    def get_serializer_class(self):
        return CourseSerializer
    
    @action(detail=False, methods=['get'])
    def enrolled(self, request):
        """Get enrolled courses for current student"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        # Mock enrolled courses
        enrolled_courses = [
            {
                'id': 1,
                'course_code': 'CS301',
                'course_name': 'Data Structures and Algorithms',
                'credits': 3,
                'professor': 'Dr. Smith',
                'schedule': 'MWF 09:00-10:00',
                'room': 'Room A101',
                'enrollment_date': timezone.now() - timedelta(days=30),
                'status': 'enrolled'
            },
            {
                'id': 2,
                'course_code': 'MATH201',
                'course_name': 'Calculus II',
                'credits': 4,
                'professor': 'Dr. Johnson',
                'schedule': 'TTh 14:00-15:30',
                'room': 'Room B205',
                'enrollment_date': timezone.now() - timedelta(days=30),
                'status': 'enrolled'
            }
        ]
        return Response(enrolled_courses)
    
    @action(detail=False, methods=['get'])
    def available(self, request):
        """Get available courses for enrollment"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        # Mock available courses
        available_courses = [
            {
                'id': 3,
                'course_code': 'CS401',
                'course_name': 'Software Engineering',
                'credits': 3,
                'professor': 'Dr. Brown',
                'schedule': 'MWF 11:00-12:00',
                'room': 'Room C301',
                'max_students': 30,
                'enrolled_students': 25,
                'prerequisites': ['CS301']
            }
        ]
        return Response(available_courses)
    
    @action(detail=False, methods=['get'])
    def recommendations(self, request):
        """Get AI-powered course recommendations"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        # Mock course recommendations
        recommendations = [
            {
                'course_id': 4,
                'course_code': 'CS350',
                'course_name': 'Database Systems',
                'reason': 'Based on your performance in Data Structures',
                'relevance_score': 0.92,
                'difficulty_match': 'Good fit'
            }
        ]
        return Response(recommendations)
    
    @action(detail=True, methods=['post'])
    def enroll(self, request, pk=None):
        """Enroll in a course"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        return Response({
            'success': True,
            'message': f'Successfully enrolled in course {pk}',
            'enrollment_id': f'ENR{pk}001'
        })
    
    @action(detail=True, methods=['delete'])
    def drop(self, request, pk=None):
        """Drop a course"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        return Response({
            'success': True,
            'message': f'Successfully dropped course {pk}'
        })


class AssignmentViewSet(viewsets.ReadOnlyModelViewSet):
    """Assignment management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        if Assignment:
            return Assignment.objects.filter(is_published=True)
        return User.objects.none()
    
    def get_serializer_class(self):
        return AssignmentSerializer
    
    def list(self, request, *args, **kwargs):
        """List assignments with filtering"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        return Response([])


# Keep the rest of your viewsets as they are...
class ScheduleViewSet(viewsets.ReadOnlyModelViewSet):
    """Schedule management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return User.objects.none()
    
    def get_serializer_class(self):
        return CourseSerializer
    
    @action(detail=False, methods=['get'])
    def weekly(self, request):
        """Get weekly schedule"""
        return Response([])
    
    @action(detail=False, methods=['get'])
    def today(self, request):
        """Get today's schedule"""
        return Response([])
    
    def list(self, request, *args, **kwargs):
        """List schedule"""
        return Response([])


class PaymentViewSet(viewsets.ReadOnlyModelViewSet):
    """Payment management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return User.objects.none()
    
    def get_serializer_class(self):
        return UserSerializer  # Fallback serializer
    
    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Get payment summary"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        summary_data = {
            'total_paid': 450000,
            'total_pending': 200000,
            'total_due': 200000,
            'next_due_date': timezone.now() + timedelta(days=30),
            'financial_aid_total': 0,
            'scholarship_amount': 0
        }
        return Response(summary_data)
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending payments"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        pending_payments = [
            {
                'id': 1,
                'description': 'Tuition Fee - Fall 2024',
                'amount': 200000,
                'due_date': timezone.now() + timedelta(days=30),
                'status': 'pending',
                'type': 'tuition'
            }
        ]
        return Response(pending_payments)
    
    @action(detail=False, methods=['get'])
    def history(self, request):
        """Get payment history"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        payment_history = [
            {
                'id': 1,
                'description': 'Tuition Fee - Spring 2024',
                'amount': 250000,
                'payment_date': timezone.now() - timedelta(days=60),
                'status': 'completed',
                'payment_method': 'bank_transfer',
                'reference': 'PAY123456'
            }
        ]
        return Response(payment_history)
    
    @action(detail=False, methods=['post'])
    def initiate(self, request):
        """Initiate payment"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        payment_data = request.data
        
        # Mock payment initiation
        response_data = {
            'success': True,
            'payment_id': 'PAY789012',
            'payment_url': 'https://payment.hectchad.edu/pay/PAY789012',
            'amount': payment_data.get('amount', 0),
            'description': payment_data.get('description', ''),
            'expires_at': timezone.now() + timedelta(hours=24)
        }
        
        return Response(response_data)
    
    @action(detail=False, methods=['get'], url_path='financial-aid/status')
    def financial_aid_status(self, request):
        """Get financial aid status"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        aid_status = {
            'has_active_aid': False,
            'aid_amount': 0,
            'aid_type': None,
            'academic_year': '2024-2025',
            'application_status': 'not_applied',
            'eligibility': {
                'eligible': True,
                'gpa_requirement': 3.0,
                'current_gpa': 3.75,
                'financial_need': True
            }
        }
        
        return Response(aid_status)
    
    @action(detail=False, methods=['post'], url_path='financial-aid/apply')
    def apply_financial_aid(self, request):
        """Apply for financial aid"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        application_data = request.data
        
        # Mock application response
        response_data = {
            'success': True,
            'application_id': 'AID2024001',
            'status': 'submitted',
            'message': 'Financial aid application submitted successfully',
            'review_timeline': '2-4 weeks',
            'required_documents': [
                'Income statement',
                'Academic transcript',
                'Financial need statement'
            ]
        }
        
        return Response(response_data)


class MessageViewSet(viewsets.ModelViewSet):
    """Message management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return User.objects.none()
    
    def get_serializer_class(self):
        return UserSerializer
    
    def list(self, request):
        """List messages"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        # Mock messages
        messages = [
            {
                'id': 1,
                'subject': 'Assignment Feedback',
                'sender': 'Dr. Smith',
                'sender_role': 'PROFESSOR',
                'content': 'Great work on your data structures assignment!',
                'timestamp': timezone.now() - timedelta(hours=2),
                'is_read': False,
                'thread_id': 'THR001'
            },
            {
                'id': 2,
                'subject': 'Course Schedule Update',
                'sender': 'Academic Office',
                'sender_role': 'ADMIN',
                'content': 'Math 201 class moved to Room B205 starting next week.',
                'timestamp': timezone.now() - timedelta(days=1),
                'is_read': True,
                'thread_id': 'THR002'
            }
        ]
        
        return Response(messages)
    
    @action(detail=False, methods=['get'])
    def conversations(self, request):
        """Get message conversations"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        conversations = [
            {
                'thread_id': 'THR001',
                'participant': 'Dr. Smith',
                'participant_role': 'PROFESSOR',
                'last_message': 'Great work on your assignment!',
                'last_message_time': timezone.now() - timedelta(hours=2),
                'unread_count': 1,
                'subject': 'Assignment Feedback'
            },
            {
                'thread_id': 'THR002',
                'participant': 'Academic Office',
                'participant_role': 'ADMIN',
                'last_message': 'Schedule update notification',
                'last_message_time': timezone.now() - timedelta(days=1),
                'unread_count': 0,
                'subject': 'Course Schedule Update'
            }
        ]
        
        return Response(conversations)
    
    @action(detail=False, methods=['get'])
    def with_user(self, request):
        """Get messages with specific user"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        user_id = request.query_params.get('user_id')
        thread_id = request.query_params.get('thread_id')
        
        if not user_id and not thread_id:
            return Response({'error': 'user_id or thread_id required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Mock conversation messages
        conversation_messages = [
            {
                'id': 1,
                'sender_id': user_id or 2,
                'sender_name': 'Dr. Smith',
                'content': 'How are you finding the data structures course?',
                'timestamp': timezone.now() - timedelta(hours=3),
                'is_from_me': False
            },
            {
                'id': 2,
                'sender_id': request.user.id,
                'sender_name': f'{request.user.first_name} {request.user.last_name}',
                'content': 'It\'s challenging but very interesting! Thank you for the extra resources.',
                'timestamp': timezone.now() - timedelta(hours=2, minutes=30),
                'is_from_me': True
            },
            {
                'id': 3,
                'sender_id': user_id or 2,
                'sender_name': 'Dr. Smith',
                'content': 'Great work on your assignment! Keep it up.',
                'timestamp': timezone.now() - timedelta(hours=2),
                'is_from_me': False
            }
        ]
        
        return Response(conversation_messages)


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    """Notification management viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return User.objects.none()
    
    def get_serializer_class(self):
        return UserSerializer


class ChatbotViewSet(viewsets.ViewSet):
    """Chatbot interaction viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['post'])
    def chat(self, request):
        """Chat with AI assistant"""
        message = request.data.get('message', '')
        
        try:
            chatbot = ChatbotEngine()
            response = chatbot.process_message(message, user=request.user)
        except:
            response = f"I received your message: {message}. The chatbot system is being set up."
        
        response_data = {
            'response': response,
            'intent': 'general',
            'confidence': 0.85,
            'quick_replies': [],
            'actions': []
        }
        
        return Response(response_data)


class AnalyticsViewSet(viewsets.ViewSet):
    """Analytics and performance viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def performance(self, request):
        """Get performance analytics"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        analytics_data = {
            'current_gpa': 3.75,
            'gpa_trend': [],
            'course_performance': [],
            'assignment_completion_rate': 85.0,
            'attendance_average': 92.0,
            'improvement_suggestions': [],
            'strength_areas': [],
            'focus_areas': []
        }
        
        return Response(analytics_data)


class ExportViewSet(viewsets.ViewSet):
    """Export and report generation viewset"""
    permission_classes = [permissions.IsAuthenticated]
    
    @action(detail=False, methods=['get'])
    def transcript(self, request):
        """Export academic transcript"""
        if request.user.role != 'STUDENT':
            return Response({'error': 'User is not a student'}, status=status.HTTP_403_FORBIDDEN)
        
        return Response({
            'message': 'Transcript export feature coming soon',
            'download_url': None
        })


# Add mock endpoint function
def mock_empty_response(request):
    """Mock endpoint that returns empty array for unimplemented features"""
    from rest_framework.response import Response
    return Response([], status=200)