import axiosInstance from './axios.config';

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
};

export const financeAPI = {
  // ─── Dashboard ──────────────────────────────────────────────────────────────
  getDashboardStats: (timeFilter = 'week') =>
    axiosInstance.get(`/finance/dashboard/stats/`, { params: { period: timeFilter } })
      .then(res => res.data),

  getRevenueAnalytics: (params = {}) =>
    axiosInstance.get('/finance/analytics/revenue/', { params })
      .then(res => res.data),

  // ─── Transaction Management ────────────────────────────────────────────────
  getTransactions: async (params = {}) => {
    const { data } = await axiosInstance.get('/finance/payments/', { params });
    return normalizeList(data);
  },

  getTransactionById: (transactionId) =>
    axiosInstance.get(`/finance/payments/${transactionId}/`)
      .then(res => res.data),

  updateTransaction: (transactionId, transactionData) =>
    axiosInstance.patch(`/finance/payments/${transactionId}/`, transactionData)
      .then(res => res.data),

  deleteTransaction: (transactionId) =>
    axiosInstance.delete(`/finance/payments/${transactionId}/`)
      .then(res => res.data),

  bulkUpdateTransactions: (transactionIds, updateData) =>
    axiosInstance.post('/finance/payments/bulk_verify/', {
      payment_ids: transactionIds,
      ...updateData
    }).then(res => res.data),

  // ─── Payment Verification ──────────────────────────────────────────────────
  getPendingPayments: async (params = {}) => {
    const { data } = await axiosInstance.get('/finance/payments/pending_verification/', { params });
    return normalizeList(data);
  },

  verifyPayment: (paymentId, verificationData) =>
    axiosInstance.post(`/finance/payments/${paymentId}/verify/`, verificationData)
      .then(res => res.data),

  rejectPayment: (paymentId, rejectionData) =>
    axiosInstance.post(`/finance/payments/${paymentId}/verify/`, {
      verification_status: 'rejected',
      admin_notes: rejectionData.note || rejectionData.admin_notes || ''
    }).then(res => res.data),

  bulkVerifyPayments: (paymentIds, verificationData) =>
    axiosInstance.post('/finance/payments/bulk_verify/', {
      payment_ids: paymentIds,
      verification_status: 'verified',
      ...verificationData
    }).then(res => res.data),

  getPaymentDetails: (paymentId) =>
    axiosInstance.get(`/finance/payments/${paymentId}/`)
      .then(res => res.data),

  uploadPaymentProof: (paymentId, file) => {
    const formData = new FormData();
    formData.append('proof_document', file);
    return axiosInstance.post(`/finance/payments/${paymentId}/upload_proof/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },

  // ─── Payment Methods and Fee Structure ─────────────────────────────────────
  getPaymentMethods: async () => {
    const { data } = await axiosInstance.get('/finance/payment-methods/');
    return normalizeList(data);
  },

  getFeeStructure: async (params = {}) => {
    const { data } = await axiosInstance.get('/finance/fee-structure/', { params });
    return normalizeList(data);
  },

  // ─── Student Accounts ──────────────────────────────────────────────────────
  getStudentAccounts: async (params = {}) => {
    const { data } = await axiosInstance.get('/finance/student-accounts/', { params });
    return normalizeList(data);
  },

  getStudentAccount: (studentId) =>
    axiosInstance.get(`/finance/student-accounts/${studentId}/`)
      .then(res => res.data),

  getStudentPaymentHistory: async (studentId, params = {}) => {
    const { data } = await axiosInstance.get(`/finance/student-accounts/${studentId}/payment_history/`, { params });
    return normalizeList(data);
  },

  getStudentFeeBreakdown: (studentId) =>
    axiosInstance.get(`/finance/student-accounts/${studentId}/fee_breakdown/`)
      .then(res => res.data),

  // ─── Payment Creation ──────────────────────────────────────────────────────
  createPayment: (paymentData) =>
    axiosInstance.post('/finance/payments/', paymentData)
      .then(res => res.data),

  createMobileMoneyPayment: (paymentData) =>
    axiosInstance.post('/finance/payments/mobile_money_payment/', paymentData)
      .then(res => res.data),

  createBankTransfer: (paymentData) => {
    const formData = new FormData();
    Object.keys(paymentData).forEach(key => {
      if (key === 'proof_document') {
        formData.append(key, paymentData[key]);
      } else if (key === 'fee_allocations') {
        formData.append(key, JSON.stringify(paymentData[key]));
      } else {
        formData.append(key, paymentData[key]);
      }
    });
    
    return axiosInstance.post('/finance/payments/bank_transfer/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },

  // ─── Payment Status ────────────────────────────────────────────────────────
  checkPaymentStatus: (paymentId) =>
    axiosInstance.get(`/finance/payments/${paymentId}/check_status/`)
      .then(res => res.data),

  // ─── Financial Reports ─────────────────────────────────────────────────────
  generateReport: (reportType, params) =>
    axiosInstance.post('/finance/reports/generate/', { 
      report_type: reportType, 
      ...params 
    }).then(res => res.data),

  getReportHistory: async (params = {}) => {
    // This would be implemented when you have a reports endpoint
    return [];
  },

  downloadReport: (reportId) =>
    axiosInstance.get(`/finance/reports/${reportId}/download/`, {
      responseType: 'blob'
    }).then(res => res.data),

  getFinancialSummary: (params = {}) =>
    axiosInstance.get('/finance/reports/summary/', { params })
      .then(res => res.data),

  getPaymentAnalytics: (params = {}) =>
    axiosInstance.get('/finance/analytics/payments/', { params })
      .then(res => res.data),

  // ─── Payment Statistics ────────────────────────────────────────────────────
  getPaymentStatistics: (params = {}) =>
    axiosInstance.get('/finance/payments/statistics/', { params })
      .then(res => res.data),

  // ─── Notifications ─────────────────────────────────────────────────────────
  getNotifications: async (params = {}) => {
    const { data } = await axiosInstance.get('/finance/notifications/', { params });
    return normalizeList(data);
  },

  markNotificationAsRead: (notificationId) =>
    axiosInstance.post(`/finance/notifications/${notificationId}/mark_as_read/`)
      .then(res => res.data),

  sendPaymentReminder: (studentIds, reminderData) =>
    axiosInstance.post('/finance/reminders/send/', {
      student_ids: studentIds,
      ...reminderData
    }).then(res => res.data),

  sendPaymentConfirmation: (paymentId, confirmationData) =>
    axiosInstance.post(`/finance/notifications/payment_confirmation/${paymentId}/`, confirmationData)
      .then(res => res.data),

  // ─── Export Functions ──────────────────────────────────────────────────────
  exportTransactions: (params = {}) =>
    axiosInstance.get('/finance/export/payments/', {
      params,
      responseType: 'blob'
    }).then(res => res.data),

  exportPayments: (params = {}) =>
    axiosInstance.get('/finance/export/payments/', {
      params,
      responseType: 'blob'
    }).then(res => res.data),

  exportFinancialReport: (reportType, params = {}) =>
    axiosInstance.get(`/finance/export/${reportType}/`, {
      params,
      responseType: 'blob'
    }).then(res => res.data),
};