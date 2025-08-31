import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CreditCard,
  DollarSign,
  Calendar,
  Download,
  Eye,
  Plus,
  Search,
  Filter,
  AlertCircle,
  CheckCircle,
  Clock,
  RefreshCw,
  Receipt,
  Smartphone,
  Building2,
  Wallet,
  Award,
  FileText,
  Bell,
  TrendingUp,
  TrendingDown,
  Shield,
  History,
  Gift
} from 'lucide-react';
import logo from '../../assets/hec_tchad_logo.png'; // Adjust path if needed

const StudentPayments = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [financialAid, setFinancialAid] = useState(null);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('current');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('mobile_money');
  const [enrolledCourses, setEnrolledCourses] = useState([]); // New state for enrolled courses

  // Mock data for frontend development
  const mockPaymentHistory = [
    { id: 1, type: 'Tuition Fee', description: 'Fall 2024 Semester Tuition - Installment 1', amount: 400000, paidDate: '2024-01-15T10:30:00', paymentMethod: 'Mobile Money', paymentCode: 'TF2024FA001', transactionId: 'TXN123456789', status: 'completed', receipt: 'receipt_001.pdf' },
    { id: 2, type: 'Registration Fee', description: 'Fall 2024 Registration Fee', amount: 50000, paidDate: '2024-01-10T14:20:00', paymentMethod: 'Bank Transfer', paymentCode: 'REG2024FA001', transactionId: 'TXN123456788', status: 'completed', receipt: 'receipt_002.pdf' },
    { id: 3, type: 'Technology Fee', description: 'Computer Lab Access Fee', amount: 30000, paidDate: '2024-01-08T09:15:00', paymentMethod: 'Online Wallet', paymentCode: 'TECH2024001', transactionId: 'TXN123456787', status: 'completed', receipt: 'receipt_003.pdf' },
    { id: 4, type: 'Course Materials', description: 'Digital Course Resources', amount: 25000, paidDate: '2024-01-05T16:45:00', paymentMethod: 'Mobile Money', paymentCode: 'MAT2024001', transactionId: 'TXN123456786', status: 'completed', receipt: 'receipt_004.pdf' },
  ];

  const mockFinancialAid = {
    currentStatus: 'active',
    totalAwarded: 300000,
    totalDisbursed: 200000,
    remainingBalance: 100000,
    scholarships: [
      { id: 1, name: 'Academic Excellence Scholarship', amount: 200000, status: 'active', disbursedAmount: 150000, nextDisbursement: '2024-02-01', requirements: 'Maintain GPA above 3.5' },
      { id: 2, name: 'Merit-Based Grant', amount: 100000, status: 'active', disbursedAmount: 50000, nextDisbursement: '2024-03-01', requirements: 'Community service hours' },
    ],
    eligiblePrograms: [
      { id: 3, name: 'Need-Based Financial Aid', maxAmount: 150000, applicationDeadline: '2024-03-15', status: 'available' },
    ],
  };

  // Mock enrolled courses with tuition fees (example data)
  const mockEnrolledCourses = [
    { id: 1, code: 'COMP101', name: 'Introduction to Programming', tuitionFee: 150000, semester: 'Fall 2024' },
    { id: 2, code: 'MATH201', name: 'Calculus II', tuitionFee: 120000, semester: 'Fall 2024' },
    { id: 3, code: 'PHYS201', name: 'Physics II', tuitionFee: 130000, semester: 'Fall 2024' },
  ];

  // Payment methods
  const paymentMethods = [
    { id: 'mobile_money', name: 'Mobile Money', icon: Smartphone, description: 'Orange Money, Moov Money, Tigo Cash', processingTime: 'Instant', fee: '1%' },
    { id: 'bank_transfer', name: 'Bank Transfer', icon: Building2, description: 'Direct bank transfer', processingTime: '1-2 business days', fee: 'Free' },
    { id: 'online_wallet', name: 'Online Wallet', icon: Wallet, description: 'Digital payment wallets', processingTime: 'Instant', fee: '0.5%' },
  ];

  // Simulate API call with mock data
  const fetchPaymentData = async () => {
    try {
      setLoading(true);
      setError(null);

      await new Promise(resolve => setTimeout(resolve, 800));

      // Calculate total tuition based on enrolled courses
      const totalTuition = mockEnrolledCourses
        .filter(course => course.semester === selectedSemester || selectedSemester === 'all')
        .reduce((sum, course) => sum + course.tuitionFee, 0);

      // Update payment summary with calculated tuition
      setPaymentSummary({
        totalPaid: 350000, // Example paid amount (adjust as needed)
        totalPending: totalTuition > 135000 ? totalTuition - 135000 : 0, // Pending = Total - Paid
        totalDue: totalTuition > 135000 ? totalTuition - 135000 : 0, // Due amount
        nextDueDate: '2025-11-15',
        financialAidTotal: 30000,
        scholarshipAmount: 20000,
      });

      // Generate pending payments based on enrolled courses
      const pendingPaymentsData = mockEnrolledCourses
        .filter(course => course.semester === selectedSemester || selectedSemester === 'all')
        .map((course, index) => ({
          id: index + 1,
          type: 'Tuition Fee',
          description: `${course.name} (${course.code}) Tuition`,
          amount: course.tuitionFee,
          dueDate: '2025-10-15', // Adjust due date as needed
          priority: 'medium',
          paymentCode: `TF${course.code}${index + 1}`,
          course: course.code,
        }));

      setPendingPayments(pendingPaymentsData);
      setPaymentHistory(mockPaymentHistory);
      setFinancialAid(mockFinancialAid);
      setEnrolledCourses(mockEnrolledCourses); // Set enrolled courses
    } catch (err) {
      setError('Failed to fetch payment data');
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPaymentData();
  }, [selectedSemester]);

  const handleMakePayment = async (paymentId) => {
    try {
      alert(`Payment initiated successfully! (Frontend demo - no backend integration yet)\n\nPayment Method: ${paymentMethod}\nTransaction will be processed shortly.`);

      const payment = pendingPayments.find(p => p.id === paymentId);
      if (payment) {
        const completedPayment = {
          ...payment,
          id: Date.now(),
          paidDate: new Date().toISOString(),
          paymentMethod: paymentMethods.find(m => m.id === paymentMethod)?.name || 'Mobile Money',
          transactionId: `TXN${Date.now()}`,
          status: 'completed',
          receipt: `receipt_${Date.now()}.pdf`,
        };

        setPaymentHistory(prev => [completedPayment, ...prev]);
        setPendingPayments(prev => prev.filter(p => p.id !== paymentId));
        setShowPaymentModal(false);
      }
    } catch (err) {
      alert('Payment failed. Please try again.');
      console.error('Payment error:', err);
    }
  };

  const handleExportStatement = () => {
    const doc = new jsPDF();

    // Add logo (top left, width 30, height auto)
    const img = new window.Image();
    img.src = logo;
    img.onload = () => {
      doc.addImage(img, 'PNG', 14, 8, 30, 12);

      doc.setFontSize(16);
      doc.text('Payment Statement', 50, 20);

      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

      // Add payment table
      doc.autoTable({
        startY: 35,
        head: [['Date', 'Type', 'Description', 'Amount', 'Method', 'Status', 'Transaction ID']],
        body: paymentHistory.map(payment => [
          new Date(payment.paidDate).toLocaleDateString(),
          payment.type,
          payment.description,
          payment.amount + ' FCFA',
          payment.paymentMethod,
          payment.status,
          payment.transactionId
        ]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { top: 35 }
      });

      // Add "Generated by" at the bottom
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(10);
      doc.text(
        `Generated by: ${window.currentUser?.fullName || 'Student'}`,
        14,
        pageHeight - 10
      );

      doc.save(`payment_statement_${new Date().toISOString().split('T')[0]}.pdf`);
    };
    // If logo is cached, onload may not fire, so fallback:
    if (img.complete) img.onload();
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'failed': return 'bg-red-100 text-red-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR').format(amount) + ' FCFA';
  };

  const getDaysUntilDue = (dueDate) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const OverviewTab = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total To Pay</p>
              <p className="text-2xl font-bold text-green-600">{formatCurrency(paymentSummary?.totalPaid || 0)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Pending Payments</p>
              <p className="text-2xl font-bold text-orange-600">{formatCurrency(paymentSummary?.totalPending || 0)}</p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Clock className="h-6 w-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Financial Aid</p>
              <p className="text-2xl font-bold text-blue-600">{formatCurrency(paymentSummary?.financialAidTotal || 0)}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Award className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Next Due</p>
              <p className="text-lg font-bold text-gray-900">
                {paymentSummary?.nextDueDate ? new Date(paymentSummary.nextDueDate).toLocaleDateString() : 'None'}
              </p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Pending Payments</h2>
            <span className="text-sm text-gray-500">{pendingPayments.length} items</span>
          </div>
        </div>
        <div className="p-6">
          {pendingPayments.length > 0 ? (
            <div className="space-y-4">
              {pendingPayments.slice(0, 3).map((payment) => {
                const daysUntilDue = getDaysUntilDue(payment.dueDate);
                const isOverdue = daysUntilDue < 0;

                return (
                  <div key={payment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs px-2 py-1 rounded-full border ${getPriorityColor(payment.priority)}`}>
                          {payment.priority.toUpperCase()}
                        </span>
                        {isOverdue && (
                          <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-800">
                            OVERDUE
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-900">{payment.type}</h3>
                      <p className="text-sm text-gray-600 mb-1">{payment.description}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>Due: {new Date(payment.dueDate).toLocaleDateString()}</span>
                        <span>Code: {payment.paymentCode}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-gray-900">{formatCurrency(payment.amount)}</div>
                      <button
                        onClick={() => {
                          setSelectedPayment(payment);
                          setShowPaymentModal(true);
                        }}
                        className="mt-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Pay Now
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">All payments up to date!</h3>
              <p className="text-gray-600">You have no pending payments at this time.</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Recent Payments</h2>
            <button
              onClick={() => setActiveTab('history')}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              View All
            </button>
          </div>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {paymentHistory.slice(0, 3).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{payment.type}</h3>
                    <p className="text-sm text-gray-600">{payment.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                      <span>{new Date(payment.paidDate).toLocaleDateString()}</span>
                      <span>{payment.paymentMethod}</span>
                      <span>ID: {payment.transactionId}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">{formatCurrency(payment.amount)}</div>
                  <button className="text-xs text-blue-600 hover:text-blue-800 mt-1">
                    <Receipt className="h-3 w-3 inline mr-1" />
                    Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const PaymentModal = () => {
    if (!showPaymentModal || !selectedPayment) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Make Payment</h2>
              <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
          </div>

          <div className="p-6">
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-gray-900 mb-2">{selectedPayment.type}</h3>
              <p className="text-gray-600 mb-2">{selectedPayment.description}</p>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Amount to Pay:</span>
                <span className="text-2xl font-bold text-gray-900">{formatCurrency(selectedPayment.amount)}</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-sm text-gray-500">Due Date:</span>
                <span className="text-sm text-gray-700">{new Date(selectedPayment.dueDate).toLocaleDateString()}</span>
              </div>
            </div>

            <div className="mb-6">
              <h4 className="font-medium text-gray-900 mb-4">Select Payment Method</h4>
              <div className="space-y-3">
                {paymentMethods.map((method) => {
                  const IconComponent = method.icon;
                  return (
                    <label key={method.id} className="flex items-center p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method.id}
                        checked={paymentMethod === method.id}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="sr-only"
                      />
                      <div className={`w-4 h-4 rounded-full border-2 mr-3 ${paymentMethod === method.id ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`}>
                        {paymentMethod === method.id && <div className="w-2 h-2 bg-white rounded-full m-0.5"></div>}
                      </div>
                      <IconComponent className="h-8 w-8 text-gray-600 mr-4" />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{method.name}</div>
                        <div className="text-sm text-gray-600">{method.description}</div>
                        <div className="text-xs text-gray-500 mt-1">Processing: {method.processingTime} • Fee: {method.fee}</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-2">
                <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Secure Payment</p>
                  <p className="text-sm text-blue-800">Your payment information is encrypted and secure. You will be redirected to the payment gateway to complete the transaction.</p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleMakePayment(selectedPayment.id)}
                className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <CreditCard className="h-4 w-4" />
                Proceed to Payment
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment information...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchPaymentData}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Payments & Financial Aid</h1>
        <div className="flex gap-2">
          <button 
            onClick={fetchPaymentData}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button 
            onClick={handleExportStatement}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Export Statement
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: DollarSign },
          { id: 'pending', label: 'Pending Payments', icon: Clock },
          { id: 'history', label: 'Payment History', icon: History },
          { id: 'financial_aid', label: 'Financial Aid', icon: Award }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab />}
      
      {activeTab === 'pending' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">All Pending Payments</h2>
          <div className="space-y-4">
            {pendingPayments.map((payment) => {
              const daysUntilDue = getDaysUntilDue(payment.dueDate);
              const isOverdue = daysUntilDue < 0;

              return (
                <div key={payment.id} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`text-xs px-2 py-1 rounded-full border ${getPriorityColor(payment.priority)}`}>
                          {payment.priority.toUpperCase()}
                        </span>
                        {isOverdue && (
                          <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-800">
                            OVERDUE BY {Math.abs(daysUntilDue)} DAYS
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-900">{payment.type}</h3>
                      <p className="text-gray-600 mb-2">{payment.description}</p>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-500">
                        <span>Due: {new Date(payment.dueDate).toLocaleDateString()}</span>
                        <span>Code: {payment.paymentCode}</span>
                        {payment.course && <span>Course: {payment.course}</span>}
                        {payment.installmentNumber && (
                          <span>Installment: {payment.installmentNumber}/{payment.totalInstallments}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right ml-6">
                      <div className="text-2xl font-bold text-gray-900">{formatCurrency(payment.amount)}</div>
                      <button
                        onClick={() => {
                          setSelectedPayment(payment);
                          setShowPaymentModal(true);
                        }}
                        className="mt-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Pay Now
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Payment History</h2>
            <div className="flex gap-2">
              <select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="current">Current Semester</option>
                <option value="fall2024">Fall 2024</option>
                <option value="spring2024">Spring 2024</option>
                <option value="all">All Time</option>
              </select>
            </div>
          </div>
          <div className="space-y-4">
            {paymentHistory.map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 rounded-lg">
                    <CheckCircle className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{payment.type}</h3>
                    <p className="text-sm text-gray-600">{payment.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500 mt-1">
                      <span>{new Date(payment.paidDate).toLocaleDateString()}</span>
                      <span>{payment.paymentMethod}</span>
                      <span>ID: {payment.transactionId}</span>
                      <span className={`px-2 py-1 rounded-full ${getStatusColor(payment.status)}`}>
                        {payment.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900">{formatCurrency(payment.amount)}</div>
                  <div className="flex gap-2 mt-2">
                    <button className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1">
                      <Receipt className="h-3 w-3" />
                      Receipt
                    </button>
                    <button className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'financial_aid' && (
        <div className="space-y-6">
          {/* Financial Aid Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Awarded</p>
                  <p className="text-2xl font-bold text-blue-600">{formatCurrency(financialAid?.totalAwarded || 0)}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Award className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Total Disbursed</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(financialAid?.totalDisbursed || 0)}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Remaining Balance</p>
                  <p className="text-2xl font-bold text-orange-600">{formatCurrency(financialAid?.remainingBalance || 0)}</p>
                </div>
                <div className="p-3 bg-orange-100 rounded-lg">
                  <Clock className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Active Scholarships */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Active Scholarships & Grants</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {financialAid?.scholarships?.map((scholarship) => (
                  <div key={scholarship.id} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{scholarship.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">{scholarship.requirements}</p>
                        <div className="grid grid-cols-2 gap-4 text-sm text-gray-500">
                          <span>Total Amount: {formatCurrency(scholarship.amount)}</span>
                          <span>Disbursed: {formatCurrency(scholarship.disbursedAmount)}</span>
                          <span>Next Disbursement: {new Date(scholarship.nextDisbursement).toLocaleDateString()}</span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            scholarship.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {scholarship.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right ml-6">
                        <div className="text-xl font-bold text-gray-900">{formatCurrency(scholarship.amount)}</div>
                        <div className="text-sm text-gray-500">
                          {Math.round((scholarship.disbursedAmount / scholarship.amount) * 100)}% disbursed
                        </div>
                        <div className="w-24 bg-gray-200 rounded-full h-2 mt-2">
                          <div 
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ width: `${(scholarship.disbursedAmount / scholarship.amount) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Available Programs */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Available Financial Aid Programs</h2>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {financialAid?.eligiblePrograms?.map((program) => (
                  <div key={program.id} className="p-4 border border-blue-200 rounded-lg bg-blue-50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{program.name}</h3>
                        <p className="text-sm text-gray-600 mb-2">Maximum Amount: {formatCurrency(program.maxAmount)}</p>
                        <p className="text-sm text-gray-500">Application Deadline: {new Date(program.applicationDeadline).toLocaleDateString()}</p>
                      </div>
                      <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                        Apply Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <PaymentModal />
    </div>
  );
};

export default StudentPayments;