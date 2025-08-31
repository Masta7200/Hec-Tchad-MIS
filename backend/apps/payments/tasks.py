from celery import shared_task
from django.utils import timezone
from django.db.models import Q
from datetime import timedelta
import logging

from .models import Payment, PaymentNotification, StudentAccount
from .mtn_service import MTNMoMoService, PaymentNotificationService

logger = logging.getLogger(__name__)


@shared_task
def check_pending_payment_status():
    """
    Check status of pending mobile money payments with MTN
    Runs every 5 minutes
    """
    try:
        # Get payments that are processing and have external reference
        pending_payments = Payment.objects.filter(
            status='processing',
            payment_method__provider='MTN',
            external_reference__isnull=False
        )
        
        mtn_service = MTNMoMoService()
        updated_count = 0
        
        for payment in pending_payments:
            try:
                result = mtn_service.check_payment_status(payment.external_reference)
                
                if result['success']:
                    if result['status'] == 'SUCCESSFUL':
                        payment.status = 'completed'
                        payment.processed_at = timezone.now()
                        payment.verification_status = 'verified'
                        payment.verified_at = timezone.now()
                        payment.mark_as_completed()
                        updated_count += 1
                        
                        # Send success notification
                        PaymentNotificationService.send_payment_confirmation(payment)
                        
                    elif result['status'] == 'FAILED':
                        payment.status = 'failed'
                        payment.provider_response.update(result)
                        updated_count += 1
                    
                    payment.save()
                    
            except Exception as e:
                logger.error(f"Error checking payment {payment.transaction_reference}: {str(e)}")
                continue
        
        logger.info(f"Updated status for {updated_count} payments")
        return f"Updated {updated_count} payments"
        
    except Exception as e:
        logger.error(f"Error in check_pending_payment_status task: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def send_payment_reminders():
    """
    Send payment reminders to students with overdue balances
    Runs daily at 9 AM
    """
    try:
        # Get students with outstanding balances
        overdue_accounts = StudentAccount.objects.filter(
            current_balance__lt=0,  # Negative balance means student owes money
            is_active=True
        )
        
        reminder_count = 0
        
        for account in overdue_accounts:
            try:
                # Check if reminder was sent in last 7 days
                recent_reminder = PaymentNotification.objects.filter(
                    student=account.student,
                    notification_type='payment_reminder',
                    sent_at__gte=timezone.now() - timedelta(days=7)
                ).exists()
                
                if not recent_reminder:
                    PaymentNotificationService.send_payment_reminder(
                        account, 
                        abs(account.current_balance)
                    )
                    reminder_count += 1
                    
            except Exception as e:
                logger.error(f"Error sending reminder to {account.student.get_full_name()}: {str(e)}")
                continue
        
        logger.info(f"Sent {reminder_count} payment reminders")
        return f"Sent {reminder_count} reminders"
        
    except Exception as e:
        logger.error(f"Error in send_payment_reminders task: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def process_failed_payments():
    """
    Process failed payments - mark as failed and notify students
    Runs every hour
    """
    try:
        # Get payments that have been processing for more than 30 minutes
        timeout_threshold = timezone.now() - timedelta(minutes=30)
        
        timeout_payments = Payment.objects.filter(
            status='processing',
            initiated_at__lte=timeout_threshold
        )
        
        failed_count = 0
        
        for payment in timeout_payments:
            try:
                # First try to check status with provider
                if payment.payment_method.provider == 'MTN' and payment.external_reference:
                    mtn_service = MTNMoMoService()
                    result = mtn_service.check_payment_status(payment.external_reference)
                    
                    if result['success'] and result['status'] != 'PENDING':
                        # Status is determined, let normal processing handle it
                        continue
                
                # Mark as failed if still pending after timeout
                payment.status = 'failed'
                payment.admin_notes = f"Payment timed out after 30 minutes"
                payment.save()
                failed_count += 1
                
                # Send failure notification
                PaymentNotification.objects.create(
                    student=payment.student_account.student,
                    payment=payment,
                    notification_type='payment_failed',
                    title=f'Payment Failed - {payment.transaction_reference}',
                    message=f'Your payment of {payment.amount} RWF has failed. Please try again.',
                    sent_via_app=True
                )
                
            except Exception as e:
                logger.error(f"Error processing failed payment {payment.transaction_reference}: {str(e)}")
                continue
        
        logger.info(f"Marked {failed_count} payments as failed")
        return f"Failed {failed_count} payments"
        
    except Exception as e:
        logger.error(f"Error in process_failed_payments task: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def generate_daily_payment_report():
    """
    Generate daily payment summary report
    Runs daily at 11 PM
    """
    try:
        today = timezone.now().date()
        
        # Get today's payments
        today_payments = Payment.objects.filter(
            initiated_at__date=today
        )
        
        # Calculate statistics
        total_payments = today_payments.count()
        total_amount = sum(p.amount for p in today_payments.filter(status='completed'))
        completed_payments = today_payments.filter(status='completed').count()
        failed_payments = today_payments.filter(status='failed').count()
        pending_payments = today_payments.filter(status__in=['pending', 'processing']).count()
        
        # Payment method breakdown
        mtn_payments = today_payments.filter(payment_method__provider='MTN').count()
        bank_payments = today_payments.filter(payment_method__type='bank_transfer').count()
        
        report_data = {
            'date': today.isoformat(),
            'total_payments': total_payments,
            'total_amount': float(total_amount),
            'completed_payments': completed_payments,
            'failed_payments': failed_payments,
            'pending_payments': pending_payments,
            'mtn_payments': mtn_payments,
            'bank_payments': bank_payments,
        }
        
        # Store report (you could save to database or send via email)
        logger.info(f"Daily payment report: {report_data}")
        
        return f"Generated daily report: {total_payments} payments, {total_amount} RWF"
        
    except Exception as e:
        logger.error(f"Error generating daily payment report: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def cleanup_old_notifications():
    """
    Clean up old notifications (older than 90 days)
    Runs weekly
    """
    try:
        cutoff_date = timezone.now() - timedelta(days=90)
        
        deleted_count = PaymentNotification.objects.filter(
            sent_at__lte=cutoff_date,
            is_read=True
        ).delete()[0]
        
        logger.info(f"Cleaned up {deleted_count} old notifications")
        return f"Cleaned up {deleted_count} notifications"
        
    except Exception as e:
        logger.error(f"Error in cleanup_old_notifications task: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def update_student_balances():
    """
    Update student account balances based on completed payments
    Runs daily at midnight
    """
    try:
        updated_count = 0
        
        for account in StudentAccount.objects.filter(is_active=True):
            try:
                # Calculate total paid from completed payments
                total_paid = Payment.objects.filter(
                    student_account=account,
                    status='completed'
                ).aggregate(total=models.Sum('amount'))['total'] or 0
                
                # Update account totals
                if account.total_paid != total_paid:
                    account.total_paid = total_paid
                    account.current_balance = account.outstanding_balance
                    account.save()
                    updated_count += 1
                    
            except Exception as e:
                logger.error(f"Error updating balance for {account.account_number}: {str(e)}")
                continue
        
        logger.info(f"Updated balances for {updated_count} student accounts")
        return f"Updated {updated_count} student balances"
        
    except Exception as e:
        logger.error(f"Error in update_student_balances task: {str(e)}")
        return f"Error: {str(e)}"


@shared_task
def send_weekly_finance_summary():
    """
    Send weekly finance summary to finance team
    Runs every Monday at 8 AM
    """
    try:
        from django.core.mail import send_mail
        from django.template.loader import render_to_string
        from django.conf import settings
        from accounts.models import User
        
        # Calculate weekly statistics
        week_start = timezone.now() - timedelta(days=7)
        
        weekly_payments = Payment.objects.filter(
            initiated_at__gte=week_start
        )
        
        stats = {
            'total_payments': weekly_payments.count(),
            'total_amount': sum(p.amount for p in weekly_payments.filter(status='completed')),
            'completed_payments': weekly_payments.filter(status='completed').count(),
            'pending_verification': weekly_payments.filter(verification_status='pending').count(),
            'failed_payments': weekly_payments.filter(status='failed').count(),
        }
        
        # Get finance team emails
        finance_users = User.objects.filter(
            role__in=['FINANCE', 'ADMIN'],
            is_active=True,
            email__isnull=False
        ).exclude(email='')
        
        if finance_users.exists():
            # Render email template
            html_message = render_to_string('emails/weekly_finance_summary.html', {
                'stats': stats,
                'week_start': week_start.date(),
                'week_end': timezone.now().date(),
            })
            
            # Send email to finance team
            send_mail(
                subject='Weekly Finance Summary - HEC TCHAD',
                message='',  # Plain text version
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email for user in finance_users],
                html_message=html_message,
                fail_silently=False
            )
            
            logger.info(f"Sent weekly summary to {finance_users.count()} finance users")
            return f"Sent summary to {finance_users.count()} users"
        else:
            logger.warning("No finance users found for weekly summary")
            return "No finance users to send summary to"
            
    except Exception as e:
        logger.error(f"Error in send_weekly_finance_summary task: {str(e)}")
        return f"Error: {str(e)}"