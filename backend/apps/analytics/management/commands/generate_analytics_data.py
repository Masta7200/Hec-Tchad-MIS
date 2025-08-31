from django.core.management.base import BaseCommand
from django.utils import timezone
from apps.analytics.models import SystemMetrics, DepartmentAnalytics
import random


class Command(BaseCommand):
    help = 'Generate sample analytics data'
    
    def handle(self, *args, **kwargs):
        # Generate system metrics
        SystemMetrics.objects.create(
            date=timezone.now().date(),
            total_students=127,
            total_professors=9,
            total_courses=15,
            total_revenue=450000,
            active_users=89,
            new_enrollments=15
        )
        
        # Generate department analytics
        departments = ['Computer Science', 'Business Administration', 'Engineering', 'Economics', 'Mathematics']
        
        for dept in departments:
            DepartmentAnalytics.objects.create(
                department_name=dept,
                date=timezone.now().date(),
                total_students=random.randint(150, 350),
                total_professors=random.randint(10, 25),
                total_courses=random.randint(15, 35),
                avg_gpa=round(random.uniform(2.8, 3.6), 2),
                completion_rate=random.uniform(75, 95),
                satisfaction_rate=random.uniform(80, 95),
                revenue=random.randint(50000000, 150000000)
            )
        
        self.stdout.write(self.style.SUCCESS('Analytics data generated successfully'))