import requests
import json
import uuid
import base64
from django.conf import settings
from django.utils import timezone
from decimal import Decimal
import logging

logger = logging.getLogger(__name__)


class MTNMoMoService:
    """MTN Mobile Money API integration service"""
    
    def __init__(self):
        self.base_url = getattr(settings, 'MTN_MOMO_BASE_URL', 'https://sandbox.momodeveloper.mtn.com')
        self.subscription_key = getattr(settings, 'MTN_MOMO_SUBSCRIPTION_KEY', '')
        self.api_user = getattr(settings, 'MTN_MOMO_API_USER', '')
        self.api_key = getattr(settings, 'MTN_MOMO_API_KEY', '')
        self.target_environment = getattr(settings, 'MTN_MOMO_TARGET_ENVIRONMENT', 'sandbox')
        self.callback_url = getattr(settings, 'MTN_MOMO_CALLBACK_URL', '')
        
        # API endpoints
        self.token_url = f"{self.base_url}/collection/token/"
        self.request_to_pay_url = f"{self.base_url}/collection/v1_0/requesttopay"
        self.transaction_status_url = f"{self.base_url}/collection/v1_0/requesttopay"
        
    def get_access_token(self):
        """Get OAuth access token for API calls"""
        try:
            # Create basic auth string
            credentials = f"{self.api_user}:{self.api_key}"
            encoded_credentials = base64.b64encode(credentials.encode()).decode()
            
            headers = {
                'Authorization': f'Basic {encoded_credentials}',
                'Ocp-Apim-Subscription-Key': self.subscription_key,
                'Content-Type': 'application/json',
                'X-Target-Environment': self.target_environment
            }
            
            response = requests.post(self.token_url, headers=headers)
            
            if response.status_code == 200:
                token_data = response.json()
                return token_data.get('access_token')
            else:
                logger.error(f"Failed to get MTN access token: {response.status_code} - {response.text}")
                return None
                
        except Exception as e:
            logger.error(f"Error getting MTN access token: {str(e)}")
            return None
    
    def initiate_payment(self, amount, phone_number, external_id, payer_message="Payment for HEC TCHAD"):
        """Initiate a payment request to MTN Mobile Money"""
        try:
            # Get access token
            access_token = self.get_access_token()
            if not access_token:
                return {'success': False, 'error': 'Failed to get access token'}
            
            # Generate reference ID
            reference_id = str(uuid.uuid4())
            
            # Prepare payment request
            payment_data = {
                "amount": str(amount),
                "currency": "RWF",
                "externalId": external_id,
                "payer": {
                    "partyIdType": "MSISDN",
                    "partyId": phone_number
                },
                "payerMessage": payer_message,
                "payeeNote": f"Payment for HEC TCHAD - {external_id}"
            }
            
            headers = {
                'Authorization': f'Bearer {access_token}',
                'X-Reference-Id': reference_id,
                'X-Target-Environment': self.target_environment,
                'Ocp-Apim-Subscription-Key': self.subscription_key,
                'Content-Type': 'application/json',
                'X-Callback-Url': self.callback_url
            }
            
            response = requests.post(
                self.request_to_pay_url,
                headers=headers,
                json=payment_data,
                timeout=30
            )
            
            if response.status_code == 202:
                # Payment request accepted
                return {
                    'success': True,
                    'reference_id': reference_id,
                    'status': 'PENDING',
                    'message': 'Payment request sent successfully'
                }
            else:
                logger.error(f"MTN payment request failed: {response.status_code} - {response.text}")
                return {
                    'success': False,
                    'error': f"Payment request failed: {response.text}",
                    'status_code': response.status_code
                }
                
        except requests.exceptions.Timeout:
            logger.error("MTN API request timeout")
            return {'success': False, 'error': 'Request timeout'}
        except Exception as e:
            logger.error(f"Error initiating MTN payment: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def check_payment_status(self, reference_id):
        """Check the status of a payment request"""
        try:
            access_token = self.get_access_token()
            if not access_token:
                return {'success': False, 'error': 'Failed to get access token'}
            
            headers = {
                'Authorization': f'Bearer {access_token}',
                'X-Target-Environment': self.target_environment,
                'Ocp-Apim-Subscription-Key': self.subscription_key
            }
            
            status_url = f"{self.transaction_status_url}/{reference_id}"
            response = requests.get(status_url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                transaction_data = response.json()
                return {
                    'success': True,
                    'status': transaction_data.get('status'),
                    'financial_transaction_id': transaction_data.get('financialTransactionId'),
                    'external_id': transaction_data.get('externalId'),
                    'amount': transaction_data.get('amount'),
                    'currency': transaction_data.get('currency'),
                    'payer': transaction_data.get('payer'),
                    'reason': transaction_data.get('reason')
                }
            elif response.status_code == 404:
                return {'success': False, 'error': 'Transaction not found'}
            else:
                logger.error(f"Failed to check payment status: {response.status_code} - {response.text}")
                return {'success': False, 'error': f"Status check failed: {response.text}"}
                
        except Exception as e:
            logger.error(f"Error checking MTN payment status: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def process_callback(self, callback_data):
        """Process callback from MTN Mobile Money"""
        try:
            # Extract relevant information from callback
            reference_id = callback_data.get('referenceId')
            status = callback_data.get('status')
            financial_transaction_id = callback_data.get('financialTransactionId')
            
            if status == 'SUCCESSFUL':
                return {
                    'success': True,
                    'status': 'COMPLETED',
                    'reference_id': reference_id,
                    'financial_transaction_id': financial_transaction_id,
                    'message': 'Payment completed successfully'
                }
            elif status == 'FAILED':
                return {
                    'success': False,
                    'status': 'FAILED',
                    'reference_id': reference_id,
                    'reason': callback_data.get('reason', 'Payment failed'),
                    'message': 'Payment failed'
                }
            else:
                return {
                    'success': True,
                    'status': status,
                    'reference_id': reference_id,
                    'message': f'Payment status: {status}'
                }
                
        except Exception as e:
            logger.error(f"Error processing MTN callback: {str(e)}")
            return {'success': False, 'error': str(e)}


class PaymentNotificationService:
    """Service for sending payment notifications"""
    
    @staticmethod
    def send_payment_confirmation(payment, method='email'):
        """Send payment confirmation to student"""
        from .models import PaymentNotification
        from django.core.mail import send_mail
        from django.template.loader import render_to_string
        
        try:
            student = payment.student_account.student
            
            # Create notification record
            notification = PaymentNotification.objects.create(
                student=student,
                payment=payment,
                notification_type='payment_received',
                title=f'Payment Received - {payment.transaction_reference}',
                message=f'Your payment of {payment.amount} RWF has been received and is being processed.',
                sent_via_email=(method == 'email'),
                sent_via_app=True
            )
            
            if method == 'email' and student.email:
                # Send email notification
                subject = f'Payment Confirmation - {payment.transaction_reference}'
                html_message = render_to_string('emails/payment_confirmation.html', {
                    'student': student,
                    'payment': payment,
                    'university_name': 'HEC TCHAD'
                })
                
                send_mail(
                    subject=subject,
                    message='',  # Plain text version can be added
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[student.email],
                    html_message=html_message,
                    fail_silently=False
                )
                
            return True
            
        except Exception as e:
            logger.error(f"Error sending payment confirmation: {str(e)}")
            return False
    
    @staticmethod
    def send_payment_reminder(student_account, overdue_amount):
        """Send payment reminder to student"""
        from .models import PaymentNotification
        
        try:
            student = student_account.student
            
            notification = PaymentNotification.objects.create(
                student=student,
                notification_type='payment_reminder',
                title='Payment Reminder',
                message=f'You have an outstanding balance of {overdue_amount} RWF. Please make payment to avoid late fees.',
                sent_via_app=True
            )
            
            # Add email/SMS sending logic here
            
            return True
            
        except Exception as e:
            logger.error(f"Error sending payment reminder: {str(e)}")
            return False


class PaymentProcessor:
    """Main payment processing service"""
    
    def __init__(self):
        self.mtn_service = MTNMoMoService()
        self.notification_service = PaymentNotificationService()
    
    def process_mobile_money_payment(self, payment):
        """Process mobile money payment through MTN"""
        try:
            # Initiate payment with MTN
            result = self.mtn_service.initiate_payment(
                amount=payment.amount,
                phone_number=payment.phone_number,
                external_id=payment.transaction_reference,
                payer_message=f"Payment for HEC TCHAD - {payment.description}"
            )
            
            if result['success']:
                # Update payment with MTN reference
                payment.external_reference = result['reference_id']
                payment.status = 'processing'
                payment.provider_response = result
                payment.save()
                
                # Send confirmation notification
                self.notification_service.send_payment_confirmation(payment)
                
                return {
                    'success': True,
                    'message': 'Payment request sent. Please check your phone for MTN prompt.',
                    'reference_id': result['reference_id']
                }
            else:
                payment.status = 'failed'
                payment.provider_response = result
                payment.save()
                
                return {
                    'success': False,
                    'message': result.get('error', 'Payment initiation failed')
                }
                
        except Exception as e:
            logger.error(f"Error processing mobile money payment: {str(e)}")
            payment.status = 'failed'
            payment.save()
            return {'success': False, 'message': str(e)}
    
    def process_bank_transfer(self, payment):
        """Process bank transfer payment (manual verification required)"""
        try:
            # Bank transfers require manual verification
            payment.status = 'pending'
            payment.verification_status = 'pending'
            payment.save()
            
            # Send confirmation notification
            self.notification_service.send_payment_confirmation(payment)
            
            return {
                'success': True,
                'message': 'Bank transfer details submitted. Verification in progress.'
            }
            
        except Exception as e:
            logger.error(f"Error processing bank transfer: {str(e)}")
            return {'success': False, 'message': str(e)}
    
    def verify_payment(self, payment, verification_status, admin_notes='', verified_by=None):
        """Verify a payment (used by finance staff)"""
        try:
            payment.verification_status = verification_status
            payment.admin_notes = admin_notes
            payment.verified_by = verified_by
            payment.verified_at = timezone.now()
            
            if verification_status == 'verified':
                payment.mark_as_completed()
                
                # Update student account fees
                self._update_student_fees(payment)
                
                # Send verification notification
                self.notification_service.send_payment_confirmation(payment, method='email')
                
            payment.save()
            
            return {'success': True, 'message': 'Payment verification updated successfully'}
            
        except Exception as e:
            logger.error(f"Error verifying payment: {str(e)}")
            return {'success': False, 'message': str(e)}
    
    def _update_student_fees(self, payment):
        """Update student fee records after successful payment"""
        try:
            from .models import StudentAccount
            
            student_account = payment.student_account
            
            # Process fee allocations
            for allocation in payment.fee_allocations:
                fee_type = allocation.get('fee_type')
                amount = Decimal(str(allocation.get('amount', 0)))
                
                # Here you would update specific fee records
                # This depends on your fee tracking implementation
                
            # Update account totals
            student_account.total_paid += payment.amount
            student_account.current_balance = student_account.outstanding_balance
            student_account.save()
            
        except Exception as e:
            logger.error(f"Error updating student fees: {str(e)}")
            raise e