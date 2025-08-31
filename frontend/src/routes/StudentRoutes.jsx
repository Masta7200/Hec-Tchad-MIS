import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import StudentLayout from '../layouts/StudentLayout';

// Import your student components
import StudentDashboard from '../components/students/StudentDashboard';
import StudentProfile from '../components/students/StudentProfile';
import StudentCourses from '../components/students/StudentCourses';
// import GradeReport from '../components/students/GradeReport';
// import PerformanceAnalytics from '../components/students/PerformanceAnalytics';
import StudentAssignments from '../components/students/StudentAssignments';
import StudentSchedule from '../components/students/StudentSchedule';
import StudentPayments from '../components/students/StudentPayments';
import StudentMessages from '../components/students/StudentMessages';

// Import other components as you create them
// import StudentAssignments from '../components/students/StudentAssignments';
// import StudentPayments from '../components/students/StudentPayments';
// import StudentSchedule from '../components/students/StudentSchedule';
// import StudentLibrary from '../components/students/StudentLibrary';
// import StudentMessages from '../components/students/StudentMessages';

const StudentRoutes = () => {
  return (
    <Routes>
      <Route path="/*" element={
        <ProtectedRoute allowedRoles={['STUDENT']}>
          <StudentLayout />
        </ProtectedRoute>
      }>
        {/* Default redirect to dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />
        
        {/* Student Routes */}
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="courses" element={<StudentCourses />} />
        <Route path="Assignments" element={<StudentAssignments />} />
        <Route path="Schedule" element={<StudentSchedule />} />
        <Route path="Payments" element={<StudentPayments />} />
        <Route path="Messages" element={<StudentMessages />} />
        {/* <Route path="analytics" element={<PerformanceAnalytics />} /> */}
        
        {/* Add these routes as you create the components */}
        {/* <Route path="assignments" element={<PlaceholderComponent title="Assignments" />} /> */}
        <Route path="schedule" element={<PlaceholderComponent title="Schedule" />} />
        <Route path="payments" element={<PlaceholderComponent title="Payments" />} />
        <Route path="library" element={<PlaceholderComponent title="Library" />} />
        <Route path="messages" element={<PlaceholderComponent title="Messages" />} />
        <Route path="settings" element={<PlaceholderComponent title="Settings" />} />
        <Route path="notifications" element={<PlaceholderComponent title="Notifications" />} />
        
        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
};

// Temporary placeholder component for undeveloped sections
const PlaceholderComponent = ({ title }) => (
  <div className="p-6">
    <div className="bg-white rounded-lg shadow p-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">
        {title}
      </h1>
      <p className="text-gray-600">
        This section is under development...
      </p>
    </div>
  </div>
);

export default StudentRoutes;