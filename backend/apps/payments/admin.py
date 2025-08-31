from django.contrib import admin
from django.utils.html import format_html
from django.urls import reverse
from django.utils.safestring import mark_safe
from .models import (
    PaymentMethod, FeeStructure, StudentAccount, Payment,
    PaymentProof, PaymentPlan, PaymentInstallment, PaymentNotification,
    PaymentCallback
)


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ['name', 'type', 'provider', 'is_active', 'created_at']
    list_filter = ['type', 'provider', 'is_active']
    search_fields = ['name', 'provider']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(FeeStructure)
class FeeStructureAdmin(admin.ModelAdmin):
    list_display = [
        'fee_type', 'program_level', 'academic_year', 'semester',
        'amount', 'currency', 'is_mandatory', 'is_active'
    ]
    list_filter = [
        'fee_type', 'program_level', 'academic_year', 
        'is_mandatory', 'is_active'
    ]
    search_fields = ['fee_type', 'department', 'academic_year']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('fee_type', 'program_level', 'department', 'academic_year', 'semester')
        }),
        ('Amount Details', {
            'fields': ('amount', 'currency', 'is_mandatory', 'due_date', 'late_penalty_rate')
        }),
        ('Additional Information', {
            'fields': ('description', 'is_active')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


class PaymentProofInline(admin.TabularInline):
    model = PaymentProof
    extra = 0
    readonly_fields = ['uploaded_at', 'file_size', 'original_filename']


@admin.register(StudentAccount)
class StudentAccountAdmin(admin.ModelAdmin):
    list_display = [
        'account_number', 'student_name', 'program_level', 
        'academic_year', 'current_balance', 'total_fees_owed', 
        'total_paid', 'outstanding_balance_display', 'is_active'
    ]
    list_filter = ['program_level', 'academic_year', 'is_active', 'payment_plan']
    search_fields = [
        'student__first_name', 'student__last_name', 
        'student__user_id', 'account_number'
    ]
    readonly_fields = [
        'account_number', 'current_balance', 'outstanding_balance_display',
        'created_at', 'updated_at'
    ]
    
    def student_name(self, obj):
        return obj.student.get_full_name()
    student_name.short_description = 'Student Name'
    
    def outstanding_balance_display(self, obj):
        balance = obj.outstanding_balance
        if balance > 0:
            return format_html(
                '<span style="color: red;">-{:,.0f} RWF</span>',
                balance
            )
        elif balance < 0:
            return format_html(
                '<span style="color: green;">+{:,.0f} RWF</span>',
                abs(balance)
            )
        else:
            return format_html('<span style="color: gray;">0 RWF</span>')
    outstanding_balance_display.short_description = 'Outstanding Balance'
    
    fieldsets = (
        ('Student Information', {
            'fields': ('student', 'account_number')
        }),
        ('Academic Details', {
            'fields': ('program_level', 'department', 'academic_year', 'semester')
        }),
        ('Financial Information', {
            'fields': (
                'current_balance', 'total_fees_owed', 'total_paid',
                'outstanding_balance_display', 'payment_plan'
            )
        }),
        ('Account Status', {
            'fields': ('is_active',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        'transaction_reference', 'student_name', 'amount_display',
        'payment_method', 'status_badge', 'verification_badge',
        'initiated_at', 'processed_at'
    ]
    list_filter = [
        'status', 'verification_status', 'payment_method__type',
        'payment_method__provider', 'initiated_at'
    ]
    search_fields = [
        'transaction_reference', 'external_reference',
        'student_account__student__first_name',
        'student_account__student__last_name',
        'student_account__student__user_id'
    ]
    readonly_fields = [
        'payment_id', 'transaction_reference', 'initiated_at',
        'processed_at', 'verified_at', 'created_at', 'updated_at'
    ]
    inlines = [PaymentProofInline]
    
    def student_name(self, obj):
        return obj.student_account.student.get_full_name()
    student_name.short_description = 'Student'
    
    def amount_display(self, obj):
        return format_html('{:,.0f} {}', obj.amount, obj.currency)
    amount_display.short_description = 'Amount'
    
    def status_badge(self, obj):
        colors = {
            'pending': 'orange',
            'processing': 'blue',
            'completed': 'green',
            'failed': 'red',
            'cancelled': 'gray',
            'refunded': 'purple'
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 2px 8px; '
            'border-radius: 4px; font-size: 10px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'
    
    def verification_badge(self, obj):
        colors = {
            'pending': 'orange',
            'verified': 'green',
            'rejected': 'red',
            'needs_review': 'blue'
        }
        color = colors.get(obj.verification_status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 2px 8px; '
            'border-radius: 4px; font-size: 10px;">{}</span>',
            color, obj.get_verification_status_display()
        )
    verification_badge.short_description = 'Verification'
    
    actions = ['verify_payments', 'reject_payments']
    
    def verify_payments(self, request, queryset):
        updated = queryset.update(verification_status='verified')
        self.message_user(
            request, 
            f'{updated} payments were successfully verified.'
        )
    verify_payments.short_description = 'Verify selected payments'
    
    def reject_payments(self, request, queryset):
        updated = queryset.update(verification_status='rejected')
        self.message_user(
            request, 
            f'{updated} payments were successfully rejected.'
        )
    reject_payments.short_description = 'Reject selected payments'
    
    fieldsets = (
        ('Payment Information', {
            'fields': (
                'payment_id', 'transaction_reference', 'external_reference',
                'student_account', 'amount', 'currency'
            )
        }),
        ('Payment Method Details', {
            'fields': ('payment_method', 'phone_number', 'bank_account')
        }),
        ('Fee Allocation', {
            'fields': ('fee_allocations',)
        }),
        ('Status Information', {
            'fields': (
                'status', 'verification_status', 'verified_by',
                'initiated_at', 'processed_at', 'verified_at'
            )
        }),
        ('Notes and Description', {
            'fields': ('description', 'student_notes', 'admin_notes')
        }),
        ('Provider Response', {
            'fields': ('provider_response',),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )


@admin.register(PaymentProof)
class PaymentProofAdmin(admin.ModelAdmin):
    list_display = [
        'payment_reference', 'document_type', 'original_filename',
        'file_size_display', 'uploaded_by', 'uploaded_at'
    ]
    list_filter = ['document_type', 'uploaded_at']
    search_fields = [
        'payment__transaction_reference', 'original_filename',
        'uploaded_by__first_name', 'uploaded_by__last_name'
    ]
    readonly_fields = ['file_size', 'uploaded_at']
    
    def payment_reference(self, obj):
        return obj.payment.transaction_reference
    payment_reference.short_description = 'Payment Reference'
    
    def file_size_display(self, obj):
        return f"{obj.file_size / 1024:.1f} KB"
    file_size_display.short_description = 'File Size'


class PaymentInstallmentInline(admin.TabularInline):
    model = PaymentInstallment
    extra = 0
    readonly_fields = ['paid_date']


@admin.register(PaymentPlan)
class PaymentPlanAdmin(admin.ModelAdmin):
    list_display = [
        'student_name', 'plan_name', 'total_amount',
        'installments_count', 'status', 'start_date', 'end_date'
    ]
    list_filter = ['status', 'start_date', 'approved_by']
    search_fields = [
        'student_account__student__first_name',
        'student_account__student__last_name',
        'plan_name'
    ]
    inlines = [PaymentInstallmentInline]
    
    def student_name(self, obj):
        return obj.student_account.student.get_full_name()
    student_name.short_description = 'Student'


@admin.register(PaymentInstallment)
class PaymentInstallmentAdmin(admin.ModelAdmin):
    list_display = [
        'payment_plan_student', 'installment_number', 'amount',
        'due_date', 'status', 'paid_date', 'is_overdue_display'
    ]
    list_filter = ['status', 'due_date', 'paid_date']
    search_fields = [
        'payment_plan__student_account__student__first_name',
        'payment_plan__student_account__student__last_name'
    ]
    readonly_fields = ['paid_date']
    
    def payment_plan_student(self, obj):
        return obj.payment_plan.student_account.student.get_full_name()
    payment_plan_student.short_description = 'Student'
    
    def is_overdue_display(self, obj):
        from django.utils import timezone
        if obj.status == 'pending' and obj.due_date < timezone.now().date():
            return format_html('<span style="color: red;">Yes</span>')
        return format_html('<span style="color: green;">No</span>')
    is_overdue_display.short_description = 'Overdue'


@admin.register(PaymentNotification)
class PaymentNotificationAdmin(admin.ModelAdmin):
    list_display = [
        'student_name', 'notification_type', 'title',
        'sent_channels', 'is_read', 'sent_at'
    ]
    list_filter = [
        'notification_type', 'sent_via_email', 'sent_via_sms',
        'sent_via_app', 'is_read', 'sent_at'
    ]
    search_fields = [
        'student__first_name', 'student__last_name',
        'title', 'message'
    ]
    readonly_fields = ['sent_at', 'read_at']
    
    def student_name(self, obj):
        return obj.student.get_full_name()
    student_name.short_description = 'Student'
    
    def sent_channels(self, obj):
        channels = []
        if obj.sent_via_email:
            channels.append('Email')
        if obj.sent_via_sms:
            channels.append('SMS')
        if obj.sent_via_app:
            channels.append('App')
        return ', '.join(channels) if channels else 'None'
    sent_channels.short_description = 'Sent Via'


@admin.register(PaymentCallback)
class PaymentCallbackAdmin(admin.ModelAdmin):
    list_display = [
        'payment_reference', 'provider', 'status',
        'processed', 'received_at', 'processed_at'
    ]
    list_filter = ['provider', 'status', 'processed', 'received_at']
    search_fields = ['payment__transaction_reference', 'provider']
    readonly_fields = ['received_at', 'processed_at']
    
    def payment_reference(self, obj):
        return obj.payment.transaction_reference
    payment_reference.short_description = 'Payment Reference'
    
    fieldsets = (
        ('Callback Information', {
            'fields': ('payment', 'provider', 'status', 'processed')
        }),
        ('Callback Data', {
            'fields': ('callback_data',)
        }),
        ('Timestamps', {
            'fields': ('received_at', 'processed_at')
        }),
    )


# Custom admin site configuration
admin.site.site_header = "HEC TCHAD - Payment Administration"
admin.site.site_title = "Payment Admin"
admin.site.index_title = "Payment Management Dashboard"