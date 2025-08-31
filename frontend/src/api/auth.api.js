import axiosInstance from './axios.config';
import Cookies from 'js-cookie';

export const authAPI = {
  // Register new user
  register: async (userData) => {
    const data = {
      email: userData.email,
      first_name: userData.firstName,
      last_name: userData.lastName,
      password: userData.password,
      confirm_password: userData.confirmPassword,
      role: 'STUDENT'
    };
    const response = await axiosInstance.post('/auth/register/', data);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await axiosInstance.post('/auth/login/', credentials);
    const { access, refresh, user } = response.data;
    
    // Store tokens in cookies
    Cookies.set('access_token', access, { expires: 1 });
    Cookies.set('refresh_token', refresh, { expires: 7 });
    
    return { user, access, refresh };
  },

  // ─── EMAIL VERIFICATION (NEW) ───────────────────────────────────────────────
  
  // Verify email after registration
  verifyEmail: async (email, otp) => {
    const response = await axiosInstance.post('/auth/verify-email/', { 
      email, 
      otp 
    });
    return response.data;
  },

  // Resend email verification OTP
  resendEmailVerificationOTP: async (email) => {
    const response = await axiosInstance.post('/auth/resend-verification-otp/', { 
      email 
    });
    return response.data;
  },

  // ─── PASSWORD RESET (EXISTING - UPDATED) ────────────────────────────────────
  
  // Send OTP for password reset
  sendPasswordResetOTP: async (email) => {
    const response = await axiosInstance.post('/auth/password-reset/', { email });
    return response.data;
  },

  // Verify OTP for password reset
  verifyOTP: async (email, otp) => {
    const response = await axiosInstance.post('/auth/verify-otp/', { email, otp });
    return response.data;
  },

  // Reset password with OTP
  resetPassword: async (email, otp, newPassword, confirmPassword) => {
    const response = await axiosInstance.post('/auth/reset-password/', {
      email,
      otp,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return response.data;
  },

  // ─── USER MANAGEMENT (EXISTING) ─────────────────────────────────────────────
  
  // Get current user
  getCurrentUser: async () => {
    const response = await axiosInstance.get('/auth/me/');
    return response.data;
  },

  // Refresh token
  refreshToken: async () => {
    const refreshToken = Cookies.get('refresh_token');
    const response = await axiosInstance.post('/auth/token/refresh/', {
      refresh: refreshToken,
    });
    
    const { access } = response.data;
    Cookies.set('access_token', access);
    
    return access;
  },

  // Logout user
  logout: async () => {
    try {
      const refreshToken = Cookies.get('refresh_token');
      if (refreshToken) {
        await axiosInstance.post('/auth/logout/', {
          refresh: refreshToken,
        });
      }
    } catch (error) {
      console.warn('Logout API call failed:', error);
    } finally {
      // Always clear cookies regardless of API call success
      Cookies.remove('access_token');
      Cookies.remove('refresh_token');
    }
  },

  // Check if email exists
  checkEmailExists: async (email) => {
    const response = await axiosInstance.post('/auth/check-email/', { email });
    return response.data;
  },

  // ─── PROFILE & SETTINGS ─────────────────────────────────────────────────────
  
  // Get user profile
  getProfile: async () => {
    const response = await axiosInstance.get('/auth/profile/');
    return response.data;
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await axiosInstance.patch('/auth/profile/', profileData);
    return response.data;
  },

  // Change password
  changePassword: async (passwordData) => {
    const response = await axiosInstance.post('/auth/change-password/', passwordData);
    return response.data;
  },
};

export default authAPI;