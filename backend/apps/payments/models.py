from django.db import models
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from decimal import Decimal
import uuid

class PaymentMethod(models.Model):
    """Available payment methods"""
    PAYMENT_TYPES = [
        ('mobile_money', 'Mobile Money'),
        ('bank_transfer', 'Bank Transfer'),
        ('cash', 'Cash'),
        ('card', 'Credit/Debit Card'),
    ]
    
    name = models.CharField(max_length=100)
    type = models.CharField(max_length=20, choices=PAYMENT_TYPES)
    provider = models.CharField(max_length=100)  # MTN, Airtel, BK, etc.
    is_active = models.BooleanField(default=True)
    configuration = models.JSONField(default=dict, blank=True)  # API keys, endpoints, etc.
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'payment_methods'
        
    def __str__(self):
        return f"{self.name} ({self.provider})"


class FeeStructure(models.Model):
    """University fee structure"""
    FEE_TYPES = [
        ('tuition', 'Tuition Fee'),
        ('registration', 'Registration Fee'),
        ('library', 'Library Fee'),
        ('examination', 'Examination Fee'),
        ('laboratory', 'Laboratory Fee'),
        ('accommodation', 'Accommodation Fee'),
        ('medical', 'Medical Fee'),
        ('sports', 'Sports Fee'),
        ('graduation', 'Graduation Fee'),
        ('late_payment', 'Late Payment Penalty'),
        ('other', 'Other Fee'),
    ]
    
    PROGRAMS = [
        ('bachelor', 'Bachelor Degree'),
        ('master', 'Master Degree'),
        ('diploma', 'Diploma'),
        ('certificate', 'Certificate'),
    ]
    
    fee_type = models.CharField(max_length=20, choices=FEE_TYPES)
    program_level = models.CharField(max_length=20, choices=PROGRAMS)
    department = models.CharField(max_length=100, blank=True)
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=20, blank=True)
    
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    currency = models.CharField(max_length=10, default='RWF')
    
    is_mandatory = models.BooleanField(default=True)
    due_date = models.DateField(null=True, blank=True)
    late_penalty_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0, 
                                          validators=[MinValueValidator(0), MaxValueValidator(100)])
    
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'fee_structures'
        unique_together = ['fee_type', 'program_level', 'academic_year', 'semester']
        
    def __str__(self):
        return f"{self.get_fee_type_display()} - {self.program_level} ({self.academic_year})"


class StudentAccount(models.Model):
    """Student financial account"""
    student = models.OneToOneField('accounts.User', on_delete=models.CASCADE, 
                                 limit_choices_to={'role': 'STUDENT'})
    account_number = models.CharField(max_length=20, unique=True)
    current_balance = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_fees_owed = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_paid = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Academic details
    program_level = models.CharField(max_length=20, choices=FeeStructure.PROGRAMS)
    department = models.CharField(max_length=100)
    academic_year = models.CharField(max_length=20)
    semester = models.CharField(max_length=20)
    
    # Account status
    is_active = models.BooleanField(default=True)
    payment_plan = models.CharField(max_length=50, default='full_payment')
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'student_accounts'
        
    def save(self, *args, **kwargs):
        if not self.account_number:
            self.account_number = f"ACC{self.student.user_id:06d}"
        super().save(*args, **kwargs)
    
    @property
    def outstanding_balance(self):
        return self.total_fees_owed - self.total_paid
    
    def __str__(self):
        return f"{self.student.get_full_name()} - {self.account_number}"


class Payment(models.Model):
    """Payment transactions"""
    PAYMENT_STATUS = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
        ('cancelled', 'Cancelled'),
        ('refunded', 'Refunded'),
    ]
    
    VERIFICATION_STATUS = [
        ('pending', 'Pending Verification'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
        ('needs_review', 'Needs Review'),
    ]
    
    # Unique identifiers
    payment_id = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    transaction_reference = models.CharField(max_length=100, unique=True, blank=True)
    external_reference = models.CharField(max_length=100, blank=True)  # MTN transaction ID
    
    # Payment details
    student_account = models.ForeignKey(StudentAccount, on_delete=models.CASCADE)
    amount = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(0)])
    currency = models.CharField(max_length=10, default='RWF')
    
    # Payment method and provider details
    payment_method = models.ForeignKey(PaymentMethod, on_delete=models.CASCADE)
    phone_number = models.CharField(max_length=20, blank=True)  # For mobile money
    bank_account = models.CharField(max_length=50, blank=True)   # For bank transfers
    
    # Fee allocation
    fee_allocations = models.JSONField(default=list)  # [{"fee_type": "tuition", "amount": 100000}, ...]
    
    # Status tracking
    status = models.CharField(max_length=20, choices=PAYMENT_STATUS, default='pending')
    verification_status = models.CharField(max_length=20, choices=VERIFICATION_STATUS, default='pending')
    
    # Timestamps
    initiated_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    verified_at = models.DateTimeField(null=True, blank=True)
    
    # Additional details
    description = models.TextField(blank=True)
    student_notes = models.TextField(blank=True)
    admin_notes = models.TextField(blank=True)
    
    # Verification details
    verified_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, 
                                   null=True, blank=True, related_name='verified_payments')
    
    # API response data
    provider_response = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'payments'
        ordering = ['-created_at']
    
    def save(self, *args, **kwargs):
        if not self.transaction_reference:
            self.transaction_reference = f"TXN{timezone.now().strftime('%Y%m%d')}{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)
    
    def mark_as_completed(self):
        self.status = 'completed'
        self.processed_at = timezone.now()
        self.save()
        
        # Update student account
        self.student_account.total_paid += self.amount
        self.student_account.current_balance = self.student_account.outstanding_balance
        self.student_account.save()
    
    def __str__(self):
        return f"Payment {self.transaction_reference} - {self.amount} {self.currency}"


class PaymentProof(models.Model):
    """Uploaded payment proof documents"""
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='proof_documents')
    document = models.FileField(upload_to='payment_proofs/%Y/%m/')
    document_type = models.CharField(max_length=50)  # receipt, bank_slip, screenshot, etc.
    file_size = models.PositiveIntegerField()
    original_filename = models.CharField(max_length=255)
    
    uploaded_at = models.DateTimeField(auto_now_add=True)
    uploaded_by = models.ForeignKey('accounts.User', on_delete=models.CASCADE)
    
    class Meta:
        db_table = 'payment_proofs'
    
    def __str__(self):
        return f"Proof for {self.payment.transaction_reference}"


class PaymentCallback(models.Model):
    """Store API callbacks from payment providers"""
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, related_name='callbacks')
    provider = models.CharField(max_length=50)  # mtn, airtel, bank, etc.
    callback_data = models.JSONField()
    status = models.CharField(max_length=50)
    processed = models.BooleanField(default=False)
    
    received_at = models.DateTimeField(auto_now_add=True)
    processed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'payment_callbacks'
        ordering = ['-received_at']
    
    def __str__(self):
        return f"Callback for {self.payment.transaction_reference} - {self.status}"


class PaymentPlan(models.Model):
    """Student payment plans (installments)"""
    PLAN_STATUS = [
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('defaulted', 'Defaulted'),
        ('cancelled', 'Cancelled'),
    ]
    
    student_account = models.ForeignKey(StudentAccount, on_delete=models.CASCADE)
    plan_name = models.CharField(max_length=100)
    total_amount = models.DecimalField(max_digits=12, decimal_places=2)
    installments_count = models.PositiveIntegerField()
    installment_amount = models.DecimalField(max_digits=12, decimal_places=2)
    
    start_date = models.DateField()
    end_date = models.DateField()
    status = models.CharField(max_length=20, choices=PLAN_STATUS, default='active')
    
    created_at = models.DateTimeField(auto_now_add=True)
    approved_by = models.ForeignKey('accounts.User', on_delete=models.SET_NULL, null=True)
    
    class Meta:
        db_table = 'payment_plans'
    
    def __str__(self):
        return f"Payment Plan for {self.student_account.student.get_full_name()}"


class PaymentInstallment(models.Model):
    """Individual installments within a payment plan"""
    INSTALLMENT_STATUS = [
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('overdue', 'Overdue'),
        ('waived', 'Waived'),
    ]
    
    payment_plan = models.ForeignKey(PaymentPlan, on_delete=models.CASCADE, related_name='installments')
    installment_number = models.PositiveIntegerField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=INSTALLMENT_STATUS, default='pending')
    
    payment = models.ForeignKey(Payment, on_delete=models.SET_NULL, null=True, blank=True)
    paid_date = models.DateField(null=True, blank=True)
    
    class Meta:
        db_table = 'payment_installments'
        unique_together = ['payment_plan', 'installment_number']
        ordering = ['installment_number']
    
    def __str__(self):
        return f"Installment {self.installment_number} - {self.amount} RWF"


class PaymentNotification(models.Model):
    """Payment-related notifications"""
    NOTIFICATION_TYPES = [
        ('payment_reminder', 'Payment Reminder'),
        ('payment_received', 'Payment Received'),
        ('payment_verified', 'Payment Verified'),
        ('payment_failed', 'Payment Failed'),
        ('overdue_notice', 'Overdue Notice'),
    ]
    
    student = models.ForeignKey('accounts.User', on_delete=models.CASCADE)
    payment = models.ForeignKey(Payment, on_delete=models.CASCADE, null=True, blank=True)
    notification_type = models.CharField(max_length=30, choices=NOTIFICATION_TYPES)
    
    title = models.CharField(max_length=200)
    message = models.TextField()
    
    sent_via_email = models.BooleanField(default=False)
    sent_via_sms = models.BooleanField(default=False)
    sent_via_app = models.BooleanField(default=True)
    
    is_read = models.BooleanField(default=False)
    sent_at = models.DateTimeField(auto_now_add=True)
    read_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'payment_notifications'
        ordering = ['-sent_at']
    
    def __str__(self):
        return f"{self.get_notification_type_display()} - {self.student.get_full_name()}"