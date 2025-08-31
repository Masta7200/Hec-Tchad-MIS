from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Sum, Count, Q, Avg
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters
from datetime import datetime, timedelta
from decimal import Decimal
from rest_framework.views import APIView
from rest_framework.decorators import api_view, permission_classes

from .models import (
    Payment, PaymentMethod, FeeStructure, StudentAccount,
    PaymentProof, PaymentPlan, PaymentNotification
)
from .serializers import (
    PaymentListSerializer, PaymentDetailSerializer, PaymentCreateSerializer,
    MobileMoneyPaymentSerializer, PaymentVerificationSerializer,
    PaymentMethodSerializer, FeeStructureSerializer, StudentAccountSerializer,
    PaymentStatsSerializer, BankTransferSerializer, PaymentNotificationSerializer
)
from .mtn_service import PaymentProcessor, MTNMoMoService
from apps.accounts.permissions import  IsFinanceUser, IsStudentUser


class PaymentViewSet(viewsets.ModelViewSet):
    """Payment management endpoints"""
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'verification_status', 'payment_method__type']
    search_fields = ['transaction_reference', 'external_reference', 'student_account__student__first_name', 
                    'student_account__student__last_name', 'student_account__student__user_id']
    ordering_fields = ['initiated_at', 'amount', 'status']
    ordering = ['-initiated_at']

    def get_queryset(self):
        queryset = Payment.objects.select_related(
            'student_account__student', 'payment_method', 'verified_by'
        ).prefetch_related('proof_documents')
        
        # Filter based on user role
        user = self.request.user
        if user.role == 'STUDENT':
            queryset = queryset.filter(student_account__student=user)
        elif user.role in ['FINANCE', 'ADMIN']:
            # Finance and admin can see all payments
            pass
        else:
            # Other roles see only their own payments if they have a student account
            queryset = queryset.filter(student_account__student=user)
        
        # Apply additional filters
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
            
        verification_filter = self.request.query_params.get('verification_status')
        if verification_filter:
            queryset = queryset.filter(verification_status=verification_filter)
        
        date_from = self.request.query_params.get('date_from')
        date_to = self.request.query_params.get('date_to')
        if date_from:
            queryset = queryset.filter(initiated_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(initiated_at__lte=date_to)
            
        return queryset

    def get_serializer_class(self):
        if self.action == 'list':
            return PaymentListSerializer
        elif self.action == 'create':
            return PaymentCreateSerializer
        return PaymentDetailSerializer

    def create(self, request, *args, **kwargs):
        """Create a new payment"""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # For students, automatically set their account
        if request.user.role == 'STUDENT':
            try:
                student_account = StudentAccount.objects.get(student=request.user)
                serializer.validated_data['student_account'] = student_account
            except StudentAccount.DoesNotExist:
                return Response(
                    {'error': 'Student account not found'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        payment = serializer.save()
        
        # Process payment based on method
        processor = PaymentProcessor()
        payment_method = payment.payment_method
        
        if payment_method.type == 'mobile_money':
            result = processor.process_mobile_money_payment(payment)
        elif payment_method.type == 'bank_transfer':
            result = processor.process_bank_transfer(payment)
        else:
            result = {'success': True, 'message': 'Payment created successfully'}
        
        if result['success']:
            response_serializer = PaymentDetailSerializer(payment, context={'request': request})
            return Response({
                'payment': response_serializer.data,
                'message': result['message']
            }, status=status.HTTP_201_CREATED)
        else:
            return Response(
                {'error': result['message']}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=False, methods=['post'], permission_classes=[IsStudentUser])
    def mobile_money_payment(self, request):
        """Initiate mobile money payment"""
        serializer = MobileMoneyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        try:
            student_account = StudentAccount.objects.get(
                id=serializer.validated_data['student_account_id'],
                student=request.user
            )
        except StudentAccount.DoesNotExist:
            return Response(
                {'error': 'Student account not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get MTN payment method
        try:
            mtn_method = PaymentMethod.objects.get(provider='MTN', type='mobile_money', is_active=True)
        except PaymentMethod.DoesNotExist:
            return Response(
                {'error': 'MTN mobile money not available'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create payment record
        payment = Payment.objects.create(
            student_account=student_account,
            amount=serializer.validated_data['amount'],
            payment_method=mtn_method,
            phone_number=serializer.validated_data['phone_number'],
            fee_allocations=serializer.validated_data['fee_allocations'],
            description=serializer.validated_data.get('description', ''),
            status='pending'
        )
        
        # Process payment
        processor = PaymentProcessor()
        result = processor.process_mobile_money_payment(payment)
        
        if result['success']:
            return Response({
                'payment_id': payment.payment_id,
                'transaction_reference': payment.transaction_reference,
                'message': result['message']
            }, status=status.HTTP_201_CREATED)
        else:
            return Response(
                {'error': result['message']}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=False, methods=['post'], permission_classes=[IsStudentUser])
    def bank_transfer(self, request):
        """Submit bank transfer payment details"""
        serializer = BankTransferSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        try:
            student_account = StudentAccount.objects.get(
                id=serializer.validated_data['student_account_id'],
                student=request.user
            )
        except StudentAccount.DoesNotExist:
            return Response(
                {'error': 'Student account not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Get bank transfer payment method
        try:
            bank_method = PaymentMethod.objects.get(type='bank_transfer', is_active=True)
        except PaymentMethod.DoesNotExist:
            return Response(
                {'error': 'Bank transfer not available'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create payment record
        payment = Payment.objects.create(
            student_account=student_account,
            amount=serializer.validated_data['amount'],
            payment_method=bank_method,
            bank_account=f"{serializer.validated_data['bank_name']} - {serializer.validated_data['account_number']}",
            external_reference=serializer.validated_data['reference_number'],
            fee_allocations=serializer.validated_data['fee_allocations'],
            description=serializer.validated_data.get('description', ''),
            status='pending',
            verification_status='pending'
        )
        
        # Upload proof document
        if 'proof_document' in serializer.validated_data:
            PaymentProof.objects.create(
                payment=payment,
                document=serializer.validated_data['proof_document'],
                document_type='bank_transfer_receipt',
                file_size=serializer.validated_data['proof_document'].size,
                original_filename=serializer.validated_data['proof_document'].name,
                uploaded_by=request.user
            )
        
        return Response({
            'payment_id': payment.payment_id,
            'transaction_reference': payment.transaction_reference,
            'message': 'Bank transfer details submitted successfully. Verification in progress.'
        }, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsFinanceUser])
    def verify(self, request, pk=None):
        """Verify a payment (Finance staff only)"""
        payment = self.get_object()
        serializer = PaymentVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        processor = PaymentProcessor()
        result = processor.verify_payment(
            payment=payment,
            verification_status=serializer.validated_data['verification_status'],
            admin_notes=serializer.validated_data.get('admin_notes', ''),
            verified_by=request.user
        )
        
        if result['success']:
            response_serializer = PaymentDetailSerializer(payment, context={'request': request})
            return Response({
                'payment': response_serializer.data,
                'message': result['message']
            })
        else:
            return Response(
                {'error': result['message']}, 
                status=status.HTTP_400_BAD_REQUEST
            )

    @action(detail=True, methods=['get'])
    def check_status(self, request, pk=None):
        """Check payment status with provider"""
        payment = self.get_object()
        
        if payment.payment_method.provider == 'MTN' and payment.external_reference:
            mtn_service = MTNMoMoService()
            result = mtn_service.check_payment_status(payment.external_reference)
            
            if result['success']:
                # Update payment status if needed
                provider_status = result['status']
                if provider_status == 'SUCCESSFUL' and payment.status != 'completed':
                    payment.status = 'completed'
                    payment.processed_at = timezone.now()
                    payment.provider_response.update(result)
                    payment.save()
                elif provider_status == 'FAILED' and payment.status != 'failed':
                    payment.status = 'failed'
                    payment.provider_response.update(result)
                    payment.save()
                
                return Response(result)
            else:
                return Response(result, status=status.HTTP_400_BAD_REQUEST)
        else:
            return Response({'error': 'Status check not available for this payment method'})

    @action(detail=False, methods=['get'], permission_classes=[IsFinanceUser])
    def pending_verification(self, request):
        """Get payments pending verification"""
        pending_payments = self.get_queryset().filter(verification_status='pending')
        serializer = PaymentListSerializer(pending_payments, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[IsFinanceUser])
    def statistics(self, request):
        """Get payment statistics"""
        queryset = self.get_queryset()
        
        # Apply date filters
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        if date_from:
            queryset = queryset.filter(initiated_at__gte=date_from)
        if date_to:
            queryset = queryset.filter(initiated_at__lte=date_to)
        
        # Calculate statistics
        total_stats = queryset.aggregate(
            total_count=Count('id'),
            total_amount=Sum('amount')
        )
        
        pending_stats = queryset.filter(status='pending').aggregate(
            pending_count=Count('id'),
            pending_amount=Sum('amount')
        )
        
        completed_stats = queryset.filter(status='completed').aggregate(
            completed_count=Count('id'),
            completed_amount=Sum('amount')
        )
        
        failed_stats = queryset.filter(status='failed').aggregate(
            failed_count=Count('id')
        )
        
        verification_pending = queryset.filter(verification_status='pending').count()
        
        # Calculate collection rate
        total_expected = queryset.aggregate(total=Sum('amount'))['total'] or 0
        total_collected = completed_stats['completed_amount'] or 0
        collection_rate = (total_collected / total_expected * 100) if total_expected > 0 else 0
        
        stats_data = {
            'total_payments': total_stats['total_count'] or 0,
            'total_amount': total_stats['total_amount'] or 0,
            'pending_payments': pending_stats['pending_count'] or 0,
            'pending_amount': pending_stats['pending_amount'] or 0,
            'completed_payments': completed_stats['completed_count'] or 0,
            'completed_amount': completed_stats['completed_amount'] or 0,
            'failed_payments': failed_stats['failed_count'] or 0,
            'verification_pending': verification_pending,
            'collection_rate': round(collection_rate, 2)
        }
        
        serializer = PaymentStatsSerializer(data=stats_data)
        serializer.is_valid()
        return Response(serializer.data)

    @action(detail=False, methods=['post'], permission_classes=[IsFinanceUser])
    def bulk_verify(self, request):
        """Bulk verify multiple payments"""
        payment_ids = request.data.get('payment_ids', [])
        verification_status = request.data.get('verification_status')
        admin_notes = request.data.get('admin_notes', '')
        
        if not payment_ids or not verification_status:
            return Response(
                {'error': 'payment_ids and verification_status are required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        payments = Payment.objects.filter(id__in=payment_ids)
        processor = PaymentProcessor()
        
        success_count = 0
        for payment in payments:
            result = processor.verify_payment(
                payment=payment,
                verification_status=verification_status,
                admin_notes=admin_notes,
                verified_by=request.user
            )
            if result['success']:
                success_count += 1
        
        return Response({
            'message': f'Successfully processed {success_count} out of {len(payment_ids)} payments'
        })


class PaymentMethodViewSet(viewsets.ReadOnlyModelViewSet):
    """Payment methods endpoints"""
    queryset = PaymentMethod.objects.filter(is_active=True)
    serializer_class = PaymentMethodSerializer
    permission_classes = [IsAuthenticated]


class FeeStructureViewSet(viewsets.ReadOnlyModelViewSet):
    """Fee structure endpoints"""
    queryset = FeeStructure.objects.filter(is_active=True)
    serializer_class = FeeStructureSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['fee_type', 'program_level', 'academic_year', 'semester']


class StudentAccountViewSet(viewsets.ReadOnlyModelViewSet):
    """Student account endpoints"""
    serializer_class = StudentAccountSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        if self.request.user.role == 'STUDENT':
            return StudentAccount.objects.filter(student=self.request.user)
        elif self.request.user.role in ['FINANCE', 'ADMIN']:
            return StudentAccount.objects.all()
        else:
            return StudentAccount.objects.none()
    
    @action(detail=True, methods=['get'])
    def payment_history(self, request, pk=None):
        """Get payment history for a student account"""
        student_account = self.get_object()
        payments = Payment.objects.filter(student_account=student_account).order_by('-initiated_at')
        serializer = PaymentListSerializer(payments, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def fee_breakdown(self, request, pk=None):
        """Get fee breakdown for a student account"""
        student_account = self.get_object()
        
        # Get applicable fees for this student
        fees = FeeStructure.objects.filter(
            program_level=student_account.program_level,
            academic_year=student_account.academic_year,
            is_active=True
        )
        
        fee_breakdown = []
        for fee in fees:
            # Calculate paid amount for this fee type
            paid_amount = Payment.objects.filter(
                student_account=student_account,
                status='completed',
                fee_allocations__contains=[{'fee_type': fee.fee_type}]
            ).aggregate(
                total=Sum('amount')
            )['total'] or 0
            
            fee_breakdown.append({
                'fee_type': fee.fee_type,
                'fee_type_display': fee.get_fee_type_display(),
                'amount_due': fee.amount,
                'amount_paid': paid_amount,
                'balance': fee.amount - paid_amount,
                'due_date': fee.due_date
            })
class PaymentNotificationViewSet(viewsets.ModelViewSet):
    """Payment notification endpoints"""
    queryset = PaymentNotification.objects.all()
    serializer_class = PaymentNotificationSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        if self.request.user.role == 'STUDENT':
            return self.queryset.filter(student_account__student=self.request.user)
        elif self.request.user.role in ['FINANCE', 'ADMIN']:
            return self.queryset.all()
        else:
            return self.queryset.none()
    
    @action(detail=False, methods=['get'])
    def unread_notifications(self, request):
        """Get unread notifications for the user"""
        notifications = self.get_queryset().filter(is_read=False)
        serializer = self.get_serializer(notifications, many=True)
        return Response(serializer.data)

# 1. MTNCallbackView
class MTNCallbackView(APIView):
    permission_classes = [IsAuthenticated]  # Or set to [] if public endpoint

    def post(self, request, *args, **kwargs):
        # Handle MTN Mobile Money callback here
        return Response({"message": "Callback received"}, status=200)

# 2. finance_dashboard_stats
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def finance_dashboard_stats(request):
    # Return dummy stats for now
    return Response({"total_payments": 0, "total_amount": 0})

# 3. revenue_analytics
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def revenue_analytics(request):
    # Return dummy analytics for now
    return Response({"revenue": []})

# 4. payment_analytics
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payment_analytics(request):
    # Return dummy analytics for now
    return Response({"payments": []})

# 5. send_payment_reminders
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def send_payment_reminders(request):
    # Dummy implementation
    return Response({"message": "Reminders sent"})

# 6. financial_summary
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def financial_summary(request):
    # Return dummy summary
    return Response({"summary": {}})

# 7. generate_financial_report
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generate_financial_report(request):
    # Dummy implementation
    return Response({"message": "Report generated"})

# 8. export_payments
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_payments(request):
    # Dummy implementation
    return Response({"message": "Payments exported"})
