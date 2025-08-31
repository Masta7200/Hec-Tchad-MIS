# def generate_payment_receipt(self, payment):
#         """Generate PDF payment receipt"""
#         buffer = io.BytesIO()
#         doc = SimpleDocTemplate(buffer, pagesize=letter)
#         story = []
        
#         # Header
#         title = Paragraph("Payment Receipt", self.styles['Title'])
#         story.append(title)
#         story.append(Spacer(1, 12))
        
#         # Receipt details
#         receipt_info = f"""
#         <b>Receipt Number:</b> {payment.payment_code}<br/>
#         <b>Student:</b> {payment.student.user.get_full_name()}<br/>
#         <b>Student ID:</b> {payment.student.student_id}<br/>
#         <b>Payment Date:</b> {payment.created_at.strftime('%Y-%m-%d %H:%M')}<br/>
#         <b>Payment Type:</b> {payment.get_payment_type_display()}<br/>
#         <b>Description:</b> {payment.description}<br/>
#         <b>Amount:</b> {payment.amount:,.0f} FCFA<br/>
#         <b>Status:</b> {payment.import re
from datetime import datetime, timedelta
from django.utils import timezone
from django.template.loader import render_to_string
from django.conf import settings
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
import io
import uuid
import random


class ChatbotEngine:
    """AI-powered chatbot engine for student queries"""
    
    def __init__(self):
        self.intents = {
            'greeting': {
                'patterns': ['hello', 'hi', 'hey', 'greetings', 'good morning', 'good afternoon'],
                'responses': [
                    "Hello! I'm your HEC TCHAD virtual assistant. How can I help you today?",
                    "Hi there! I'm here to help with your academic questions.",
                    "Greetings! What can I assist you with today?"
                ]
            },
            'grades': {
                'patterns': ['grade', 'gpa', 'marks', 'score', 'performance', 'result', 'transcript'],
                'responses': [
                    "I can help you check your grades and academic performance.",
                ]
            },
            'payments': {
                'patterns': ['payment', 'fee', 'tuition', 'money', 'pay', 'bill', 'financial', 'invoice'],
                'responses': [
                    "I can provide information about your payments and fees.",
                ]
            },
            'schedule': {
                'patterns': ['schedule', 'class', 'timetable', 'time', 'when', 'calendar'],
                'responses': [
                    "I can show you your class schedule and upcoming sessions.",
                ]
            },
            'assignments': {
                'patterns': ['assignment', 'homework', 'deadline', 'submit', 'due', 'project'],
                'responses': [
                    "Let me help you with your assignments and deadlines.",
                ]
            },
            'enrollment': {
                'patterns': ['enroll', 'register', 'course', 'subject', 'add', 'drop', 'withdraw'],
                'responses': [
                    "I can guide you through the course enrollment process.",
                ]
            },
            'library': {
                'patterns': ['library', 'book', 'resource', 'hours', 'open', 'borrow'],
                'responses': [
                    "Here's information about library services and hours.",
                ]
            },
            'financial_aid': {
                'patterns': ['scholarship', 'financial aid', 'grant', 'funding', 'bursary'],
                'responses': [
                    "I can provide information about your financial aid and scholarships.",
                ]
            },
            'technical_support': {
                'patterns': ['help', 'problem', 'error', 'technical', 'support', 'issue', 'login'],
                'responses': [
                    "I can help you with technical issues and support.",
                ]
            },
            'contact': {
                'patterns': ['contact', 'professor', 'teacher', 'admin', 'office', 'phone', 'email'],
                'responses': [
                    "I can help you find contact information.",
                ]
            }
        }
        
        self.responses = {
            'grades': self._handle_grades_query,
            'payments': self._handle_payments_query,
            'schedule': self._handle_schedule_query,
            'assignments': self._handle_assignments_query,
            'enrollment': self._handle_enrollment_query,
            'library': self._handle_library_query,
            'financial_aid': self._handle_financial_aid_query,
            'technical_support': self._handle_technical_support_query,
            'contact': self._handle_contact_query,
        }
    
    def process_message(self, message, user=None):
        """Process user message and return appropriate response"""
        message = message.lower().strip()
        
        # Detect intent
        intent = self._detect_intent(message)
        
        if intent == 'greeting':
            return random.choice(self.intents['greeting']['responses'])
        
        if intent in self.responses:
            return self.responses[intent](message, user)
        
        return self._default_response()
    
    def _detect_intent(self, message):
        """Detect user intent from message"""
        for intent, data in self.intents.items():
            for pattern in data['patterns']:
                if re.search(r'\b' + re.escape(pattern) + r'\b', message):
                    return intent
        return 'unknown'
    
    def _handle_grades_query(self, message, user):
        """Handle grades-related queries"""
        if not user:
            return "Please log in to view your grades."
        
        try:
            # Import here to avoid circular imports
            from .models import CourseEnrollment
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            enrollments = CourseEnrollment.objects.filter(
                student=student,
                is_active=True
            ).select_related('course').exclude(final_grade__isnull=True)
            
            if not enrollments.exists():
                return "You don't have any grades available yet."
            
            response = "Here are your recent grades:\n\n"
            
            for enrollment in enrollments[:5]:  # Show last 5 grades
                grade_percent = enrollment.grade_percentage or 0
                response += f"📚 {enrollment.course.name} ({enrollment.course.code}): {grade_percent}% ({enrollment.final_grade})\n"
            
            # Show current GPA
            current_gpa = student.current_gpa
            response += f"\n📊 Current GPA: {current_gpa:.2f}"
            
            response += "\n\nWould you like to see detailed grade breakdown or generate a transcript?"
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing your grades right now. Please try again later."
    
    def _handle_payments_query(self, message, user):
        """Handle payment-related queries"""
        if not user:
            return "Please log in to view your payment information."
        
        try:
            from .models import Payment
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            payments = Payment.objects.filter(student=student).order_by('-created_at')[:3]
            
            if not payments.exists():
                return "You don't have any payment records yet."
            
            response = "Here's your payment information:\n\n"
            
            total_paid = 0
            for payment in payments:
                status_icon = "✅" if payment.status == 'completed' else "⏳"
                response += f"{status_icon} {payment.amount} FCFA - {payment.get_payment_type_display()}\n"
                response += f"   Date: {payment.created_at.strftime('%Y-%m-%d')}\n"
                response += f"   Status: {payment.get_status_display()}\n"
                if payment.status == 'completed':
                    total_paid += payment.amount
            
            response += f"\n💰 Total Paid: {total_paid:,.0f} FCFA"
            
            # Check for pending payments
            pending = Payment.objects.filter(student=student, status='pending')
            if pending.exists():
                response += f"\n⚠️ You have {pending.count()} pending payment(s)"
                # Show next due payment
                next_due = pending.filter(due_date__gte=timezone.now()).order_by('due_date').first()
                if next_due:
                    days_left = (next_due.due_date.date() - timezone.now().date()).days
                    response += f"\n📅 Next due: {next_due.amount:,.0f} FCFA in {days_left} days"
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing your payment information. Please try again later."
    
    def _handle_schedule_query(self, message, user):
        """Handle schedule-related queries"""
        if not user:
            return "Please log in to view your schedule."
        
        try:
            from .models import Schedule, CourseEnrollment
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            today = timezone.now().date()
            current_day = today.weekday() + 1  # Convert to 1-7 format (Monday = 1)
            
            # Get today's classes
            enrollments = CourseEnrollment.objects.filter(student=student, is_active=True)
            schedules = Schedule.objects.filter(
                course__in=[e.course for e in enrollments],
                day_of_week=current_day,
                is_active=True
            ).select_related('course', 'professor').order_by('start_time')
            
            if not schedules.exists():
                return "You don't have any classes scheduled for today. Enjoy your free time! 😊"
            
            response = f"📅 Your schedule for {today.strftime('%A, %B %d')}:\n\n"
            
            for schedule in schedules:
                response += f"🕐 {schedule.start_time.strftime('%H:%M')} - {schedule.end_time.strftime('%H:%M')}\n"
                response += f"   📚 {schedule.course.name} ({schedule.course.code})\n"
                response += f"   📍 {schedule.room}, {schedule.building}\n"
                response += f"   👨‍🏫 {schedule.professor.user.get_full_name()}\n"
                response += f"   📖 {schedule.get_session_type_display()}\n\n"
            
            # Show next class
            now = timezone.now().time()
            next_class = schedules.filter(start_time__gt=now).first()
            if next_class:
                response += f"⏰ Next class: {next_class.course.name} at {next_class.start_time.strftime('%H:%M')}"
            else:
                response += "✅ No more classes today!"
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing your schedule. Please try again later."
    
    def _handle_assignments_query(self, message, user):
        """Handle assignment-related queries"""
        if not user:
            return "Please log in to view your assignments."
        
        try:
            from .models import Assignment, AssignmentSubmission, CourseEnrollment
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            
            # Get assignments for user's enrolled courses
            enrollments = CourseEnrollment.objects.filter(student=student, is_active=True)
            assignments = Assignment.objects.filter(
                course__in=[e.course for e in enrollments],
                due_date__gte=timezone.now(),
                is_published=True
            ).select_related('course', 'professor').order_by('due_date')[:5]
            
            if not assignments.exists():
                return "You don't have any upcoming assignments. Great job staying on top of your work! 🎉"
            
            response = "📝 Your upcoming assignments:\n\n"
            
            for assignment in assignments:
                # Check if already submitted
                submission = AssignmentSubmission.objects.filter(
                    assignment=assignment,
                    student=student
                ).first()
                
                status_icon = "✅" if submission and submission.status in ['submitted', 'graded'] else "📋"
                days_left = (assignment.due_date.date() - timezone.now().date()).days
                
                response += f"{status_icon} {assignment.title}\n"
                response += f"   📚 Course: {assignment.course.name} ({assignment.course.code})\n"
                response += f"   📅 Due: {assignment.due_date.strftime('%Y-%m-%d %H:%M')}\n"
                response += f"   ⏰ Days left: {days_left}\n"
                response += f"   📊 Points: {assignment.max_points}\n"
                response += f"   🎯 Priority: {assignment.get_priority_display()}\n"
                
                if submission:
                    if submission.status == 'graded' and submission.score:
                        response += f"   ✅ Score: {submission.score}/{assignment.max_points}\n"
                    else:
                        response += f"   ✅ Submitted: {submission.submitted_at.strftime('%Y-%m-%d')}\n"
                
                response += "\n"
            
            # Add summary
            total_assignments = assignments.count()
            submitted_count = AssignmentSubmission.objects.filter(
                assignment__in=assignments,
                student=student,
                status__in=['submitted', 'graded']
            ).count()
            
            response += f"📈 Progress: {submitted_count}/{total_assignments} completed"
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing your assignments. Please try again later."
    
    def _handle_enrollment_query(self, message, user):
        """Handle enrollment-related queries"""
        if not user:
            return "Please log in to manage your enrollment."
        
        response = "🎓 Enrollment Information:\n\n"
        response += "I can help you with:\n"
        response += "• View your current courses\n"
        response += "• Available courses for registration\n"
        response += "• Enrollment deadlines\n"
        response += "• Course prerequisites\n\n"
        
        try:
            from .models import CourseEnrollment, Course
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            
            current_enrollments = CourseEnrollment.objects.filter(
                student=student,
                is_active=True
            ).select_related('course')
            
            if current_enrollments.exists():
                response += "📚 Your current courses:\n"
                total_credits = 0
                for enrollment in current_enrollments:
                    response += f"• {enrollment.course.name} ({enrollment.course.code}) - {enrollment.course.credits} credits\n"
                    total_credits += enrollment.course.credits
                response += f"\n📊 Total Credits: {total_credits}\n\n"
            
            # Show available courses count
            enrolled_course_ids = current_enrollments.values_list('course_id', flat=True)
            available_courses_count = Course.objects.filter(
                is_active=True
            ).exclude(id__in=enrolled_course_ids).count()
            
            response += f"📖 Available courses for enrollment: {available_courses_count}\n\n"
            response += "For enrollment assistance, please contact the registrar's office or visit the student portal."
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing enrollment information. Please try again later."
    
    def _handle_library_query(self, message, user):
        """Handle library-related queries"""
        response = "📚 Library Information:\n\n"
        response += "🕐 Library Hours:\n"
        response += "• Monday - Friday: 8:00 AM - 8:00 PM\n"
        response += "• Saturday: 9:00 AM - 5:00 PM\n"
        response += "• Sunday: 1:00 PM - 6:00 PM\n\n"
        
        response += "📖 Services Available:\n"
        response += "• Book borrowing and returns\n"
        response += "• Study rooms reservation\n"
        response += "• Computer and internet access\n"
        response += "• Research assistance\n"
        response += "• Printing and scanning\n\n"
        
        response += "📍 Location: Ground Floor, Main Building\n"
        response += "📞 Contact: library@hec-tchad.edu\n"
        response += "📱 Online catalog: Available on student portal"
        
        return response
    
    def _handle_financial_aid_query(self, message, user):
        """Handle financial aid queries"""
        if not user:
            return "Please log in to view your financial aid information."
        
        response = "💰 Financial Aid Information:\n\n"
        
        try:
            from .models import FinancialAid
            
            # Get student profile
            if not hasattr(user, 'student_profile'):
                return "Student profile not found. Please contact support."
            
            student = user.student_profile
            aid_records = FinancialAid.objects.filter(student=student)
            
            if aid_records.exists():
                response += "Your financial aid records:\n"
                total_aid_amount = 0
                total_disbursed = 0
                
                for aid in aid_records:
                    response += f"• {aid.name}\n"
                    response += f"  Type: {aid.get_aid_type_display()}\n"
                    response += f"  Amount: {aid.total_amount:,.0f} FCFA\n"
                    response += f"  Disbursed: {aid.disbursed_amount:,.0f} FCFA\n"
                    response += f"  Status: {aid.get_status_display()}\n"
                    
                    if aid.status == 'active' and aid.next_disbursement:
                        response += f"  Next Disbursement: {aid.next_disbursement.strftime('%Y-%m-%d')}\n"
                    
                    total_aid_amount += aid.total_amount
                    total_disbursed += aid.disbursed_amount
                    response += "\n"
                
                response += f"💼 Total Aid Awarded: {total_aid_amount:,.0f} FCFA\n"
                response += f"💰 Total Disbursed: {total_disbursed:,.0f} FCFA\n"
                response += f"📊 Remaining: {total_aid_amount - total_disbursed:,.0f} FCFA\n\n"
            else:
                response += "You don't have any financial aid records.\n\n"
            
            response += "Available financial aid options:\n"
            response += "• Merit-based scholarships\n"
            response += "• Need-based grants\n"
            response += "• Work-study programs\n"
            response += "• Payment plans\n\n"
            
            response += "📞 For more information, contact the Financial Aid Office:\n"
            response += "Email: financialaid@hec-tchad.edu\n"
            response += "Phone: +235 XXX-XXXX"
            
            return response
            
        except Exception as e:
            return "I'm having trouble accessing financial aid information. Please try again later."
    
    def _handle_technical_support_query(self, message, user):
        """Handle technical support queries"""
        response = "🔧 Technical Support:\n\n"
        response += "Common issues I can help with:\n"
        response += "• Password reset\n"
        response += "• Account access problems\n"
        response += "• Portal navigation\n"
        response += "• Email setup\n"
        response += "• System troubleshooting\n\n"
        
        if 'password' in message or 'login' in message:
            response += "🔐 Password Issues:\n"
            response += "1. Try resetting your password using the 'Forgot Password' link\n"
            response += "2. Check if Caps Lock is on\n"
            response += "3. Clear your browser cache\n"
            response += "4. Try a different browser\n\n"
        
        response += "📞 For technical support:\n"
        response += "• Email: it-support@hec-tchad.edu\n"
        response += "• Phone: +235 XXX-XXXX\n"
        response += "• Office Hours: Monday-Friday, 8AM-5PM\n"
        response += "• Emergency Support: Available 24/7"
        
        return response
    
    def _handle_contact_query(self, message, user):
        """Handle contact information queries"""
        response = "📞 Contact Information:\n\n"
        response += "🏢 Main Office:\n"
        response += "• Address: [HEC TCHAD Address]\n"
        response += "• Phone: +235 XXX-XXXX\n"
        response += "• Email: info@hec-tchad.edu\n\n"
        
        response += "🏛️ Key Departments:\n"
        response += "• Registrar: registrar@hec-tchad.edu\n"
        response += "• Financial Aid: financialaid@hec-tchad.edu\n"
        response += "• IT Support: it-support@hec-tchad.edu\n"
        response += "• Library: library@hec-tchad.edu\n"
        response += "• Student Services: studentservices@hec-tchad.edu\n\n"
        
        response += "🕐 Office Hours:\n"
        response += "• Monday - Friday: 8:00 AM - 5:00 PM\n"
        response += "• Saturday: 9:00 AM - 1:00 PM\n"
        response += "• Sunday: Closed\n\n"
        
        response += "📍 Campus Map and directions available on our website."
        
        return response
    
    def _default_response(self):
        """Default response for unknown queries"""
        responses = [
            "I'm not sure I understand. Could you rephrase your question?",
            "I'm here to help! Could you be more specific about what you need?",
            "I can assist with grades, payments, schedules, assignments, and more. What would you like to know?",
            "Sorry, I didn't catch that. Try asking about your grades, schedule, or payments.",
        ]
        return random.choice(responses)
    
    def generate_conversation_id(self):
        """Generate unique conversation ID"""
        return str(uuid.uuid4())
    
    def format_response_for_web(self, response):
        """Format response for web display"""
        # Convert newlines to HTML breaks
        response = response.replace('\n', '<br>')
        
        # Add some basic styling for common elements
        response = re.sub(r'📚 ([^<]+)', r'<span class="course-name">📚 \1</span>', response)
        response = re.sub(r'✅ ([^<]+)', r'<span class="completed">✅ \1</span>', response)
        response = re.sub(r'⏳ ([^<]+)', r'<span class="pending">⏳ \1</span>', response)
        response = re.sub(r'📞 ([^<]+)', r'<span class="contact-info">📞 \1</span>', response)
        
        return response


class PDFGenerator:
    """Utility class for generating PDF reports"""
    
    def __init__(self):
        self.styles = getSampleStyleSheet()
    
    def generate_grade_report(self, student, enrollments):
        """Generate PDF grade report for student"""
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        story = []
        
        # Header
        title = Paragraph(f"Grade Report - {student.user.get_full_name()}", self.styles['Title'])
        story.append(title)
        story.append(Spacer(1, 12))
        
        # Student info
        student_info = f"""
        <b>Student ID:</b> {student.student_id}<br/>
        <b>Department:</b> {student.department}<br/>
        <b>Year of Study:</b> {student.year_of_study}<br/>
        <b>Current Semester:</b> {student.current_semester}<br/>
        <b>Generated:</b> {timezone.now().strftime('%Y-%m-%d %H:%M')}
        """
        story.append(Paragraph(student_info, self.styles['Normal']))
        story.append(Spacer(1, 12))
        
        # Grades table
        table_data = [['Course', 'Code', 'Credits', 'Grade', 'Percentage', 'Points']]
        
        for enrollment in enrollments:
            grade_point = enrollment.get_grade_point() or 0.0
            percentage = enrollment.grade_percentage or 0
            
            table_data.append([
                enrollment.course.name,
                enrollment.course.code,
                str(enrollment.course.credits),
                enrollment.final_grade or 'N/A',
                f"{percentage}%",
                str(grade_point)
            ])
        
        table = Table(table_data)
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 14),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
            ('GRID', (0, 0), (-1, -1), 1, colors.black)
        ]))
        
        story.append(table)
        story.append(Spacer(1, 12))
        
        # GPA calculation
        current_gpa = student.current_gpa
        gpa_text = f"<b>Cumulative GPA:</b> {current_gpa:.2f}"
        story.append(Paragraph(gpa_text, self.styles['Normal']))
        
        doc.build(story)
        pdf = buffer.getvalue()
        buffer.close()
        
        return pdf
    
    def generate_payment_receipt(self, payment):
        """Generate PDF payment receipt"""
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter)
        story = []
        
        # Header
        title = Paragraph("Payment Receipt", self.styles['Title'])
        story.append(title)
        story.append(Spacer(1, 12))
        
        # Receipt details
        receipt_info = f"""
        <b>Receipt Number:</b> {payment.payment_code}<br/>
        <b>Student:</b> {payment.student.user.get_full_name()}<br/>
        <b>Student ID:</b> {payment.student.student_id}<br/>
        <b>Payment Date:</b> {payment.created_at.strftime('%Y-%m-%d %H:%M')}<br/>
        <b>Payment Type:</b> {payment.get_payment_type_display()}<br/>
        <b>Description:</b> {payment.description}<br/>
        <b>Amount:</b> {payment.amount:,.0f} FCFA<br/>
        <b>Status:</b> {payment.get_status_display()}<br/>
        <b>Payment Method:</b> {payment.get_payment_method_display() if payment.payment_method else 'N/A'}<br/>
        <b>Transaction ID:</b> {payment.transaction_id or 'N/A'}
        """
        story.append(Paragraph(receipt_info, self.styles['Normal']))
        story.append(Spacer(1, 24))
        
        # Add course info if payment is course-related
        if payment.course:
            course_info = f"""
            <b>Course:</b> {payment.course.name} ({payment.course.code})<br/>
            <b>Semester:</b> {payment.course.semester} {payment.course.year}
            """
            story.append(Paragraph(course_info, self.styles['Normal']))
            story.append(Spacer(1, 12))
        
        # Add installment info if applicable
        if payment.installment_number and payment.total_installments:
            installment_info = f"""
            <b>Installment:</b> {payment.installment_number} of {payment.total_installments}
            """
            story.append(Paragraph(installment_info, self.styles['Normal']))
            story.append(Spacer(1, 12))
        
        # Footer
        footer = Paragraph("Thank you for your payment!", self.styles['Normal'])
        story.append(footer)
        
        doc.build(story)
        pdf = buffer.getvalue()
        buffer.close()
        
        return pdf


class NotificationManager:
    """Manage student notifications"""
    
    @staticmethod
    def send_assignment_reminder(student, assignment):
        """Send assignment deadline reminder"""
        try:
            subject = f"Assignment Reminder: {assignment.title}"
            
            context = {
                'student': student,
                'assignment': assignment,
                'course': assignment.course,
                'days_left': (assignment.due_date.date() - timezone.now().date()).days,
                'due_date': assignment.due_date.strftime('%B %d, %Y at %I:%M %p'),
                'max_points': assignment.max_points,
                'priority': assignment.get_priority_display(),
                'estimated_time': assignment.estimated_time
            }
            
            html_message = render_to_string('emails/assignment_reminder.html', context)
            
            # Here you would integrate with your email service
            # from django.core.mail import send_mail
            # send_mail(subject, '', settings.DEFAULT_FROM_EMAIL, [student.user.email], html_message=html_message)
            
            return True
            
        except Exception as e:
            print(f"Error sending assignment reminder: {e}")
            return False
    
    @staticmethod
    def send_grade_notification(student, enrollment):
        """Send grade notification"""
        try:
            subject = f"New Grade Posted: {enrollment.course.name}"
            
            context = {
                'student': student,
                'enrollment': enrollment,
                'course': enrollment.course,
                'grade': enrollment.final_grade,
                'percentage': enrollment.grade_percentage,
                'grade_point': enrollment.get_grade_point(),
                'professor': enrollment.professor
            }
            
            html_message = render_to_string('emails/grade_notification.html', context)
            
            # from django.core.mail import send_mail
            # send_mail(subject, '', settings.DEFAULT_FROM_EMAIL, [student.user.email], html_message=html_message)
            
            return True
            
        except Exception as e:
            print(f"Error sending grade notification: {e}")
            return False
    
    @staticmethod
    def send_payment_confirmation(student, payment):
        """Send payment confirmation"""
        try:
            subject = f"Payment Confirmation - {payment.amount:,.0f} FCFA"
            
            context = {
                'student': student,
                'payment': payment,
                'payment_type': payment.get_payment_type_display(),
                'status': payment.get_status_display(),
                'course': payment.course,
                'receipt_number': payment.payment_code,
                'transaction_id': payment.transaction_id
            }
            
            html_message = render_to_string('emails/payment_confirmation.html', context)
            
            # from django.core.mail import send_mail
            # send_mail(subject, '', settings.DEFAULT_FROM_EMAIL, [student.user.email], html_message=html_message)
            
            return True
            
        except Exception as e:
            print(f"Error sending payment confirmation: {e}")
            return False


# Helper functions
def calculate_gpa(enrollments):
    """Calculate GPA from course enrollments"""
    if not enrollments:
        return 0.0
    
    total_points = 0
    total_credits = 0
    
    for enrollment in enrollments:
        grade_point = enrollment.get_grade_point()
        if grade_point is not None:
            total_points += grade_point * enrollment.course.credits
            total_credits += enrollment.course.credits
    
    return total_points / total_credits if total_credits > 0 else 0.0


def get_grade_letter(percentage):
    """Convert percentage to letter grade"""
    if percentage >= 90:
        return 'A'
    elif percentage >= 85:
        return 'A-'
    elif percentage >= 80:
        return 'B+'
    elif percentage >= 75:
        return 'B'
    elif percentage >= 70:
        return 'B-'
    elif percentage >= 65:
        return 'C+'
    elif percentage >= 60:
        return 'C'
    elif percentage >= 55:
        return 'C-'
    elif percentage >= 50:
        return 'D+'
    elif percentage >= 45:
        return 'D'
    elif percentage >= 40:
        return 'D-'
    else:
        return 'F'


def get_grade_points(letter_grade):
    """Convert letter grade to points"""
    grade_points = {
        'A': 4.0, 'A-': 3.7,
        'B+': 3.3, 'B': 3.0, 'B-': 2.7,
        'C+': 2.3, 'C': 2.0, 'C-': 1.7,
        'D+': 1.3, 'D': 1.0, 'D-': 0.7,
        'F': 0.0
    }
    return grade_points.get(letter_grade, 0.0)


def format_currency(amount):
    """Format currency amount"""
    return f"{amount:,.0f} FCFA"


def is_business_day(date):
    """Check if date is a business day"""
    return date.weekday() < 5  # Monday = 0, Sunday = 6


def get_next_business_day(date):
    """Get next business day"""
    next_day = date + timedelta(days=1)
    while not is_business_day(next_day):
        next_day += timedelta(days=1)
    return next_day


def sanitize_input(text):
    """Sanitize user input"""
    if not text:
        return ""
    
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    
    # Remove special characters that might cause issues
    text = re.sub(r'[<>"\']', '', text)
    
    # Limit length
    return text[:1000]


def validate_student_id(student_id):
    """Validate student ID format"""
    pattern = r'^[A-Z]{2,3}\d{4,6}$'
    return re.match(pattern, student_id.upper()) is not None


def generate_student_id():
    """Generate new student ID"""
    from .models import Student
    
    prefix = "HEC"
    year = timezone.now().year
    
    # Get the last student ID for this year
    last_student = Student.objects.filter(
        student_id__startswith=f"{prefix}{year}"
    ).order_by('-student_id').first()
    
    if last_student:
        # Extract the sequence number and increment
        try:
            last_sequence = int(last_student.student_id[-3:])
            new_sequence = last_sequence + 1
        except (ValueError, IndexError):
            new_sequence = 1
    else:
        new_sequence = 1
    
    return f"{prefix}{year}{new_sequence:03d}"


def create_notification(student, title, message, notification_type, **kwargs):
    """Create a notification for a student"""
    try:
        from .models import Notification
        
        notification_data = {
            'student': student,
            'title': title,
            'message': message,
            'notification_type': notification_type,
        }
        
        # Add optional related objects
        if 'course' in kwargs:
            notification_data['course'] = kwargs['course']
        if 'assignment' in kwargs:
            notification_data['assignment'] = kwargs['assignment']
        if 'payment' in kwargs:
            notification_data['payment'] = kwargs['payment']
        
        notification = Notification.objects.create(**notification_data)
        return notification
        
    except Exception as e:
        print(f"Error creating notification: {e}")
        return None


def log_student_activity(student, activity_type, description, **kwargs):
    """Log student activity for analytics"""
    try:
        from .models import StudentActivity
        
        activity_data = {
            'student': student,
            'activity_type': activity_type,
            'description': description,
        }
        
        # Add optional related objects and metadata
        if 'course' in kwargs:
            activity_data['course'] = kwargs['course']
        if 'assignment' in kwargs:
            activity_data['assignment'] = kwargs['assignment']
        if 'ip_address' in kwargs:
            activity_data['ip_address'] = kwargs['ip_address']
        if 'user_agent' in kwargs:
            activity_data['user_agent'] = kwargs['user_agent']
        
        activity = StudentActivity.objects.create(**activity_data)
        return activity
        
    except Exception as e:
        print(f"Error logging student activity: {e}")
        return None


def get_academic_calendar():
    """Get current academic calendar information"""
    now = timezone.now()
    
    # Determine current semester based on month
    if now.month >= 9 or now.month <= 1:
        semester = "Fall"
        year = now.year if now.month >= 9 else now.year - 1
    elif now.month >= 2 and now.month <= 5:
        semester = "Spring"
        year = now.year
    else:
        semester = "Summer"
        year = now.year
    
    return {
        'current_semester': f"{semester} {year}",
        'semester': semester,
        'year': year,
        'academic_year': f"{year}-{year + 1}" if semester == "Fall" else f"{year - 1}-{year}"
    }


def calculate_attendance_percentage(student, course):
    """Calculate attendance percentage for a student in a course"""
    try:
        from .models import Schedule
        
        # Get total scheduled classes for the course
        total_classes = Schedule.objects.filter(
            course=course,
            is_active=True,
            day_of_week__lte=timezone.now().weekday() + 1
        ).count()
        
        if total_classes == 0:
            return 0.0
        
        # This is a simplified calculation
        # In a real system, you'd track actual attendance records
        enrollment = student.course_enrollments.filter(course=course, is_active=True).first()
        if enrollment:
            return float(enrollment.attendance_percentage)
        
        return 0.0
        
    except Exception as e:
        print(f"Error calculating attendance: {e}")
        return 0.0


def get_student_dashboard_stats(student):
    """Get comprehensive dashboard statistics for a student"""
    from .models import CourseEnrollment, Assignment, AssignmentSubmission, Payment, Notification
    
    try:
        # Basic counts
        enrolled_courses = CourseEnrollment.objects.filter(student=student, is_active=True)
        total_courses = enrolled_courses.count()
        
        # Assignment statistics
        course_ids = enrolled_courses.values_list('course_id', flat=True)
        total_assignments = Assignment.objects.filter(
            course_id__in=course_ids,
            is_published=True
        ).count()
        
        completed_assignments = AssignmentSubmission.objects.filter(
            student=student,
            status__in=['submitted', 'graded']
        ).count()
        
        # Payment statistics
        pending_payments = Payment.objects.filter(
            student=student,
            status='pending'
        ).count()
        
        total_paid = Payment.objects.filter(
            student=student,
            status='completed'
        ).aggregate(total=Sum('amount'))['total'] or 0
        
        # Notification count
        unread_notifications = Notification.objects.filter(
            student=student,
            is_read=False
        ).count()
        
        return {
            'total_courses': total_courses,
            'total_assignments': total_assignments,
            'completed_assignments': completed_assignments,
            'pending_assignments': total_assignments - completed_assignments,
            'completion_rate': (completed_assignments / total_assignments * 100) if total_assignments > 0 else 0,
            'pending_payments': pending_payments,
            'total_paid': total_paid,
            'current_gpa': student.current_gpa,
            'unread_notifications': unread_notifications
        }
        
    except Exception as e:
        print(f"Error getting dashboard stats: {e}")
        return {
            'total_courses': 0,
            'total_assignments': 0,
            'completed_assignments': 0,
            'pending_assignments': 0,
            'completion_rate': 0,
            'pending_payments': 0,
            'total_paid': 0,
            'current_gpa': 0.0,
            'unread_notifications': 0
        }