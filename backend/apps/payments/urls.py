from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    PaymentViewSet, PaymentMethodViewSet, FeeStructureViewSet,
    StudentAccountViewSet, PaymentNotificationViewSet,
    MTNCallbackView, finance_dashboard_stats, revenue_analytics,
    payment_analytics, send_payment_reminders, financial_summary,
    generate_financial_report, export_payments
)

# Create router and register viewsets
router = DefaultRouter()
router.register(r'payments', PaymentViewSet, basename='payments')
router.register(r'payment-methods', PaymentMethodViewSet, basename='payment-methods')
router.register(r'fee-structure', FeeStructureViewSet, basename='fee-structure')
router.register(r'student-accounts', StudentAccountViewSet, basename='student-accounts')
router.register(r'notifications', PaymentNotificationViewSet, basename='notifications')

app_name = 'payments'

urlpatterns = [
    # Router URLs
    path('', include(router.urls)),
    
    
    # Payment Callbacks
    path('callbacks/mtn/', MTNCallbackView.as_view(), name='mtn-callback'),
    
    # Finance Dashboard APIs
    path('dashboard/stats/', finance_dashboard_stats, name='dashboard-stats'),
    path('analytics/revenue/', revenue_analytics, name='revenue-analytics'),
    path('analytics/payments/', payment_analytics, name='payment-analytics'),
    
    # Financial Operations
    path('reminders/send/', send_payment_reminders, name='send-reminders'),
    path('reports/summary/', financial_summary, name='financial-summary'),
    path('reports/payment/' , generate_financial_report, name='generate-payment-report'),
    path('reports/generate/', generate_financial_report, name='generate-report'),
    path('export/payments/', export_payments, name='export-payments'),
    path('export/transactions/', export_payments, name='export-transactions'),
    path('export/financials/', export_payments, name='export-financials'),
]