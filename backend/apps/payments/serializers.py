from rest_framework import serializers
from django.utils import timezone
from decimal import Decimal
from .models import (
    Payment, PaymentMethod, FeeStructure, StudentAccount, 
    PaymentProof, PaymentPlan, PaymentInstallment, PaymentNotification
)


class PaymentMethodSerializer(serializers.ModelSerializer):
    """Serializer for payment methods"""
    
    class Meta:
        model = PaymentMethod
        fields = ['id', 'name', 'type', 'provider', 'is_active']


class FeeStructureSerializer(serializers.ModelSerializer):
    """Serializer for fee structure"""
    fee_type_display = serializers.CharField(source='get_fee_type_display', read_only=True)
    program_level_display = serializers.CharField(source='get_program_level_display', read_only=True)
    
    class Meta:
        model = FeeStructure
        fields = [
            'id', 'fee_type', 'fee_type_display', 'program_level', 
            'program_level_display', 'department', 'academic_year', 
            'semester', 'amount', 'currency', 'is_mandatory', 
            'due_date', 'late_penalty_rate', 'description'
        ]


class StudentAccountSerializer(serializers.ModelSerializer):
    """Serializer for student account"""
    student_name = serializers.CharField(source='student.get_full_name', read_only=True)
    student_id = serializers.CharField(source='student.user_id', read_only=True)
    outstanding_balance = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    
    class Meta:
        model = StudentAccount
        fields = [
            'id', 'student', 'student_name', 'student_id', 'account_number',
            'current_balance', 'total_fees_owed', 'total_paid', 'outstanding_balance',
            'program_level', 'department', 'academic_year', 'semester',
            'is_active', 'payment_plan'
        ]
        read_only_fields = ['account_number', 'current_balance']


class PaymentProofSerializer(serializers.ModelSerializer):
    """Serializer for payment proof documents"""
    file_url = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentProof
        fields = [
            'id', 'document', 'file_url', 'document_type', 
            'file_size', 'original_filename', 'uploaded_at'
        ]
        read_only_fields = ['file_size', 'uploaded_at']
    
    def get_file_url(self, obj):
        if obj.document:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.document.url)
        return None


class PaymentListSerializer(serializers.ModelSerializer):
    """Serializer for payment list view"""
    student_name = serializers.CharField(source='student_account.student.get_full_name', read_only=True)
    student_id = serializers.CharField(source='student_account.student.user_id', read_only=True)
    payment_method_name = serializers.CharField(source='payment_method.name', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    verification_status_display = serializers.CharField(source='get_verification_status_display', read_only=True)
    
    class Meta:
        model = Payment
        fields = [
            'id', 'payment_id', 'transaction_reference', 'student_name', 'student_id',
            'amount', 'currency', 'payment_method_name', 'status', 'status_display',
            'verification_status', 'verification_status_display', 'initiated_at',
            'processed_at', 'description'
        ]


class PaymentDetailSerializer(serializers.ModelSerializer):
    """Detailed serializer for payment"""
    student_account = StudentAccountSerializer(read_only=True)
    payment_method = PaymentMethodSerializer(read_only=True)
    proof_documents = PaymentProofSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    verification_status_display = serializers.CharField(source='get_verification_status_display', read_only=True)
    verified_by_name = serializers.CharField(source='verified_by.get_full_name', read_only=True)
    
    class Meta:
        model = Payment
        fields = [
            'id', 'payment_id', 'transaction_reference', 'external_reference',
            'student_account', 'amount', 'currency', 'payment_method',
            'phone_number', 'bank_account', 'fee_allocations', 'status',
            'status_display', 'verification_status', 'verification_status_display',
            'initiated_at', 'processed_at', 'verified_at', 'description',
            'student_notes', 'admin_notes', 'verified_by_name', 'proof_documents',
            'provider_response'
        ]
        read_only_fields = [
            'payment_id', 'transaction_reference', 'external_reference',
            'initiated_at', 'processed_at', 'verified_at', 'provider_response'
        ]


class PaymentCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating payments"""
    proof_documents = serializers.ListField(
        child=serializers.FileField(), required=False, write_only=True
    )
    
    class Meta:
        model = Payment
        fields = [
            'student_account', 'amount', 'payment_method', 'phone_number',
            'bank_account', 'fee_allocations', 'description', 'student_notes',
            'proof_documents'
        ]
    
    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Amount must be greater than zero")
        return value
    
    def validate_phone_number(self, value):
        if value and self.initial_data.get('payment_method'):
            # Get payment method to check if phone number is required
            try:
                payment_method = PaymentMethod.objects.get(id=self.initial_data['payment_method'])
                if payment_method.type == 'mobile_money' and not value:
                    raise serializers.ValidationError("Phone number is required for mobile money payments")
                
                # Validate Rwanda phone number format
                if value and not value.startswith(('078', '079', '072', '073')):
                    raise serializers.ValidationError("Invalid Rwanda phone number format")
                    
            except PaymentMethod.DoesNotExist:
                pass
        return value
    
    def validate_fee_allocations(self, value):
        if not value:
            raise serializers.ValidationError("Fee allocations are required")
        
        total_allocated = sum(Decimal(str(allocation.get('amount', 0))) for allocation in value)
        payment_amount = self.initial_data.get('amount')
        
        if payment_amount and total_allocated != Decimal(str(payment_amount)):
            raise serializers.ValidationError("Fee allocations must sum up to the payment amount")
            
        return value
    
    def create(self, validated_data):
        proof_files = validated_data.pop('proof_documents', [])
        payment = Payment.objects.create(**validated_data)
        
        # Create proof documents
        for proof_file in proof_files:
            PaymentProof.objects.create(
                payment=payment,
                document=proof_file,
                document_type='receipt',  # Default type, can be made dynamic
                file_size=proof_file.size,
                original_filename=proof_file.name,
                uploaded_by=self.context['request'].user
            )
        
        return payment


class MobileMoneyPaymentSerializer(serializers.Serializer):
    """Serializer for MTN Mobile Money payment initiation"""
    student_account_id = serializers.IntegerField()
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=100)
    phone_number = serializers.CharField(max_length=20)
    fee_allocations = serializers.ListField(
        child=serializers.DictField(), allow_empty=False
    )
    description = serializers.CharField(max_length=255, required=False)
    
    def validate_phone_number(self, value):
        # Remove any spaces or dashes
        phone = value.replace(' ', '').replace('-', '')
        
        # Check if it's a valid Rwanda MTN number
        if not phone.startswith(('25078', '078', '25079', '079')):
            raise serializers.ValidationError("Invalid MTN Rwanda phone number")
            
        # Normalize to international format
        if phone.startswith('078') or phone.startswith('079'):
            phone = '250' + phone
            
        return phone
    
    def validate_fee_allocations(self, value):
        if not value:
            raise serializers.ValidationError("Fee allocations cannot be empty")
        
        for allocation in value:
            if 'fee_type' not in allocation or 'amount' not in allocation:
                raise serializers.ValidationError("Each allocation must have fee_type and amount")
                
        return value


class PaymentVerificationSerializer(serializers.Serializer):
    """Serializer for payment verification"""
    verification_status = serializers.ChoiceField(choices=Payment.VERIFICATION_STATUS)
    admin_notes = serializers.CharField(required=False, allow_blank=True)
    
    def validate_verification_status(self, value):
        if value not in ['verified', 'rejected', 'needs_review']:
            raise serializers.ValidationError("Invalid verification status")
        return value


class PaymentInstallmentSerializer(serializers.ModelSerializer):
    """Serializer for payment installments"""
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    is_overdue = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentInstallment
        fields = [
            'id', 'installment_number', 'amount', 'due_date', 'status',
            'status_display', 'paid_date', 'is_overdue'
        ]
    
    def get_is_overdue(self, obj):
        if obj.status == 'pending' and obj.due_date < timezone.now().date():
            return True
        return False


class PaymentPlanSerializer(serializers.ModelSerializer):
    """Serializer for payment plans"""
    student_name = serializers.CharField(source='student_account.student.get_full_name', read_only=True)
    installments = PaymentInstallmentSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    
    class Meta:
        model = PaymentPlan
        fields = [
            'id', 'student_name', 'plan_name', 'total_amount', 'installments_count',
            'installment_amount', 'start_date', 'end_date', 'status', 'status_display',
            'installments', 'created_at'
        ]


class PaymentNotificationSerializer(serializers.ModelSerializer):
    """Serializer for payment notifications"""
    notification_type_display = serializers.CharField(source='get_notification_type_display', read_only=True)
    student_name = serializers.CharField(source='student.get_full_name', read_only=True)
    
    class Meta:
        model = PaymentNotification
        fields = [
            'id', 'student_name', 'notification_type', 'notification_type_display',
            'title', 'message', 'sent_via_email', 'sent_via_sms', 'sent_via_app',
            'is_read', 'sent_at', 'read_at'
        ]


class PaymentStatsSerializer(serializers.Serializer):
    """Serializer for payment statistics"""
    total_payments = serializers.IntegerField()
    total_amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    pending_payments = serializers.IntegerField()
    pending_amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    completed_payments = serializers.IntegerField()
    completed_amount = serializers.DecimalField(max_digits=15, decimal_places=2)
    failed_payments = serializers.IntegerField()
    verification_pending = serializers.IntegerField()
    collection_rate = serializers.DecimalField(max_digits=5, decimal_places=2)


class BankTransferSerializer(serializers.Serializer):
    """Serializer for bank transfer payment"""
    student_account_id = serializers.IntegerField()
    amount = serializers.DecimalField(max_digits=12, decimal_places=2, min_value=100)
    bank_name = serializers.CharField(max_length=100)
    account_number = serializers.CharField(max_length=50)
    reference_number = serializers.CharField(max_length=100)
    transfer_date = serializers.DateField()
    fee_allocations = serializers.ListField(child=serializers.DictField())
    description = serializers.CharField(max_length=255, required=False)
    proof_document = serializers.FileField(required=True)