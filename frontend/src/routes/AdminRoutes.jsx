import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';
import AdminDashboard from '../components/admin/AdminDashboard';
import UserManagement from '../components/admin/UserManagement';
import SystemSettings from '../components/admin/SystemSettings';
import CourseManagement from '../components/admin/CourseManagement';
import Communications from '../components/admin/Communications';
import AIAnalytics from '../components/admin/AIAnalytics';
import TranscriptManagement from '../components/admin/TranscriptManagement';
// Import other admin components as they're created

const AdminRoutes = () => {
  return (
    <ProtectedRoute allowedRoles={['ADMIN']}>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="settings" element={<SystemSettings />} />
          {/* Add more routes as components are created */}
          <Route path="courses" element={<CourseManagement />} />
          <Route path="payments" element={<div>Payment Management (Coming Soon)</div>} />
          <Route path="exams" element={<div>Examination Management (Coming Soon)</div>} />
          <Route path="communications" element={<Communications  />} />
          <Route path="analytics" element={< AIAnalytics />} />
          <Route path="transcripts" element={<TranscriptManagement />} />
        </Route>
      </Routes>
    </ProtectedRoute>
  );
};

export default AdminRoutes;