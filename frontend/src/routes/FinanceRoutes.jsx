import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import FinanceLayout from '../layouts/FinanceLayout';
import FinanceDashboard from '../components/finance/FinanceDashboard';
import TransactionManagement from '../components/finance/TransactionManagement';
import PaymentVerification from '../components/finance/PaymentVerification';
import FinancialReports from '../components/finance/FinancialReports';
// import ScholarshipManagement from '../components/finance/ScholarshipManagement';

const FinanceRoutes = () => {
  return (
    <ProtectedRoute allowedRoles={['FINANCE', 'ADMIN']}>
      <Routes>
        <Route element={<FinanceLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<FinanceDashboard />} />
          <Route path="transactions" element={<TransactionManagement />} />
          <Route path="verification" element={<PaymentVerification />} />
          <Route path="reports" element={<FinancialReports />} />
          {/* <Route path="scholarships" element={<ScholarshipManagement />} /> */}
        </Route>
      </Routes>
    </ProtectedRoute>
  );
};

export default FinanceRoutes;