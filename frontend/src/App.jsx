import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { store } from './store';
import { getCurrentUser } from './store/authSlice';

// Components
import LoginForm from './components/auth/LoginForm';
import RegisterForm from './components/auth/RegisterForm';
import ForgotPassword from './components/auth/ForgotPassword';
import ProtectedRoute from './components/common/ProtectedRoute';
import AdminRoutes from './routes/AdminRoutes';
import ProfessorRoutes from './routes/ProfessorRoutes'; // ✅ Add this line
import StudentRoutes from './routes/StudentRoutes';
import Dashboard from './pages/Dashboard';
import FinanceRoutes from './routes/FinanceRoutes';

function AppContent() {
  const dispatch = store.dispatch;

  useEffect(() => {
    // Check if user is logged in on app load
    const token = document.cookie.includes('access_token');
    if (token) {
      dispatch(getCurrentUser());
    }
  }, [dispatch]);

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginForm />} />
        <Route path="/register" element={<RegisterForm />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        
        {/* Admin Routes */}
        <Route path="/admin/*" element={<AdminRoutes />} />

        {/* Professor Routes */}
        <Route path="/professor/*" element={<ProfessorRoutes />} /> {/* ✅ Add this line */}
        
        {/* Student Routes */}
        <Route path="/student/*" element={<StudentRoutes />} />
        {/* Finance Routes */}
        <Route path="/finance/*" element={<FinanceRoutes />} />
          

        {/* Example general protected route */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Default Redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>

      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
      />
    </>
  );
}

function App() {
  return (
    <Provider store={store}>
      <Router>
        <AppContent />
      </Router>
    </Provider>
  );
}

export default App;
