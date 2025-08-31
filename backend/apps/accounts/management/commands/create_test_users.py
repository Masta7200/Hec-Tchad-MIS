from django.core.management.base import BaseCommand
from apps.accounts.models import User


class Command(BaseCommand):
    help = 'Create test users for development'
    
    def handle(self, *args, **kwargs):
        # Create admin user
        if not User.objects.filter(email='admin@hectchad.edu').exists():
            admin = User.objects.create_superuser(
                email='admin@hectchad.edu',
                first_name='Admin',
                last_name='User',
                password='Admin@123'
            )
            self.stdout.write(
                self.style.SUCCESS(f'Admin user created: {admin.user_id}')
            )
        
        # Create professor user
        if not User.objects.filter(email='professor@hectchad.edu').exists():
            professor = User.objects.create_user(
                email='professor@hectchad.edu',
                first_name='John',
                last_name='Doe',
                password='Prof@123',
                role='PROFESSOR',
                is_verified=True
            )
            self.stdout.write(
                self.style.SUCCESS(f'Professor user created: {professor.user_id}')
            )
        
        # Create student user
        if not User.objects.filter(email='student@hectchad.edu').exists():
            student = User.objects.create_user(
                email='student@hectchad.edu',
                first_name='Jane',
                last_name='Smith',
                password='Student@123',
                role='STUDENT',
                is_verified=True
            )
            self.stdout.write(
                self.style.SUCCESS(f'Student user created: {student.user_id}')
            )