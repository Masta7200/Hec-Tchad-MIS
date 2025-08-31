import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/common/ProtectedRoute';
import ProfessorLayout from '../layouts/ProfessorLayout';

// Import your professor components
import ProfessorDashboard from '../components/professor/ProfessorDashboard';
import ProfessorGradesReports from '../components/professor/ProfessorGradesReports';
import ProfessorCourses from '../components/professor/ProfessorCourses';
import ProfessorStudents from '../components/professor/ProfessorStudents';
import ProfessorCommunications from '../components/professor/ProfessorCommunications';
import ProfessorExaminations from '../components/professor/ProfessorExaminations';
import Attendance from '../components/professor/ProfessorAttendance';
// Import other components as you create them
// import ProfessorCourses from '../components/professor/ProfessorCourses';
// import ProfessorStudents from '../components/professor/ProfessorStudents';
// import ProfessorExaminations from '../components/professor/ProfessorExaminations';
// import ProfessorCommunications from '../components/professor/ProfessorCommunications';
// import ProfessorAnalytics from '../components/professor/ProfessorAnalytics';
// import ProfessorSchedule from '../components/professor/ProfessorSchedule';

const ProfessorRoutes = () => {
  return (
    <ProtectedRoute allowedRoles={['PROFESSOR']}>
      <Routes>
        <Route path="/" element={<ProfessorLayout />}>
          {/* Default redirect to dashboard */}
          <Route index element={<Navigate to="dashboard" replace />} />
          
          {/* Professor Routes */}
          <Route path="dashboard" element={<ProfessorDashboard />} />
          <Route path="grades" element={<ProfessorGradesReports />} />
          <Route path="courses" element={<ProfessorCourses />} />
          <Route path="students" element={<ProfessorStudents />} />
          <Route path="communications" element={<ProfessorCommunications />} />
          <Route path="examinations" element={ <ProfessorExaminations />} />
          <Route path="attendance" element={<Attendance />} />
          
          {/* Add these routes as you create the components */}
          {/* <Route path="courses" element={<ProfessorCourses />} /> */}
          {/* <Route path="students" element={<ProfessorStudents />} /> */}
          {/* <Route path="examinations" element={<ProfessorExaminations />} /> */}
          {/* <Route path="communications" element={<ProfessorCommunications />} /> */}
          {/* <Route path="analytics" element={<ProfessorAnalytics />} /> */}
          {/* <Route path="schedule" element={<ProfessorSchedule />} /> */}
          
          Temporary placeholder for undeveloped routes
          <Route path="courses" element={<PlaceholderComponent title="My Courses" />} />
          <Route path="students" element={<PlaceholderComponent title="Student Records" />} />
          <Route path="examinations" element={<PlaceholderComponent title="Examinations" />} />
          <Route path="communications" element={<PlaceholderComponent title="Communications" />} />
          <Route path="analytics" element={<PlaceholderComponent title="Performance Analytics" />} />
          <Route path="schedule" element={<PlaceholderComponent title="Class Schedule" />} />
          <Route path="attendance" element={<PlaceholderComponent title="Attendance" />} />
          
          {/* Catch-all route */}
        </Route>
      </Routes>
    </ProtectedRoute>
  );
};

// Temporary placeholder component for undeveloped sections
const PlaceholderComponent = ({ title }) => (
  <div className="p-6">
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <p className="text-gray-600">This section is under development...</p>
    </div>
  </div>
);

export default ProfessorRoutes;