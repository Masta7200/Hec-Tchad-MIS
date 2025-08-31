from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.courses.models import Course, CourseSchedule
from apps.accounts.models import User
from datetime import timedelta, time
import random


class Command(BaseCommand):
    help = 'Generate sample course data'
    
    def handle(self, *args, **kwargs):
        departments = ['Computer Science', 'Business Administration', 'Engineering', 'Economics', 'Mathematics']
        
        # Get professors
        professors = list(User.objects.filter(role='PROFESSOR'))
        
        if not professors:
            self.stdout.write(self.style.WARNING('No professors found. Creating sample professors...'))
            # Create sample professors
            for i in range(5):
                professor = User.objects.create_user(
                    email=f'professor{i}@hectchad.edu',
                    first_name=f'Professor{i}',
                    last_name=f'Sample',
                    password='Prof@123',
                    role='PROFESSOR',
                    department=random.choice(departments),
                    is_verified=True
                )
                professors.append(professor)
        
        # Sample course data
        courses_data = [
            {
                'code': 'CS101',
                'name': 'Introduction to Programming',
                'dept': 'Computer Science',
                'credits': 3,
                'fee': 150000
            },
            {
                'code': 'BA201',
                'name': 'Business Management',
                'dept': 'Business Administration',
                'credits': 4,
                'fee': 180000
            },
            {
                'code': 'MATH301',
                'name': 'Advanced Calculus',
                'dept': 'Mathematics',
                'credits': 3,
                'fee': 160000
            },
            {
                'code': 'ENG202',
                'name': 'Engineering Mechanics',
                'dept': 'Engineering',
                'credits': 4,
                'fee': 200000
            },
            {
                'code': 'ECO101',
                'name': 'Microeconomics',
                'dept': 'Economics',
                'credits': 3,
                'fee': 140000
            }
        ]
        
        for course_data in courses_data:
            if not Course.objects.filter(course_code=course_data['code']).exists():
                course = Course.objects.create(
                    course_code=course_data['code'],
                    course_name=course_data['name'],
                    description=f"This course covers fundamental concepts of {course_data['name']}",
                    department=course_data['dept'],
                    credits=course_data['credits'],
                    professor=random.choice(professors),
                    max_students=random.randint(30, 60),
                    enrolled_students=random.randint(15, 40),
                    semester='FALL',
                    academic_year='2024-2025',
                    start_date=timezone.now().date(),
                    end_date=timezone.now().date() + timedelta(days=120),
                    tuition_fee=course_data['fee'],
                    status='ACTIVE',
                    rating=round(random.uniform(3.5, 5.0), 1),
                    completion_rate=random.uniform(70, 95),
                    average_grade=random.uniform(65, 85)
                )
                
                # Create schedules
                days = ['MON', 'WED', 'FRI']
                for day in random.sample(days, 2):
                    CourseSchedule.objects.create(
                        course=course,
                        day=day,
                        start_time=time(random.choice([9, 11, 14, 16]), 0),
                        end_time=time(random.choice([11, 13, 16, 18]), 0),
                        room=f"Room {random.randint(101, 305)}"
                    )
                
                self.stdout.write(self.style.SUCCESS(f'Created course: {course.course_code}'))
        
        self.stdout.write(self.style.SUCCESS('Course data generated successfully'))