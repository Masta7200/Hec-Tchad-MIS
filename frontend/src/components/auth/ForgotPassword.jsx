import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiMail, FiLock, FiEye, FiEyeOff, FiCheckCircle } from 'react-icons/fi';
import { authAPI } from '../../api/auth.api';
import logo from '../../assets/hec_tchad_logo.png';

const emailSchema = yup.object({
  email: yup.string().email('Invalid email').required('Email is required'),
});

const otpSchema = yup.object({
  otp: yup.string().length(6, 'OTP must be 6 digits').required('OTP is required'),
});

const passwordSchema = yup.object({
  password: yup
    .string()
    .min(8, 'Password must be at least 8 characters')
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\$%\^&\*])/,
      'Password must contain uppercase, lowercase, number and special character'
    )
    .required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Please confirm your password'),
});

const ForgotPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Determine the mode based on URL or query params
  const searchParams = new URLSearchParams(location.search);
  const mode = searchParams.get('mode') || 'forgot'; // 'forgot' or 'verify'
  const emailFromQuery = searchParams.get('email') || '';
  
  const [step, setStep] = useState(() => {
    if (mode === 'verify' && emailFromQuery) {
      return 'verify-email'; // For email verification after signup
    }
    return 'email'; // For password reset
  });
  
  const [email, setEmail] = useState(emailFromQuery);
  const [otp, setOtp] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Forms
  const emailForm = useForm({
    resolver: yupResolver(emailSchema),
    defaultValues: { email: emailFromQuery }
  });

  const otpForm = useForm({
    resolver: yupResolver(otpSchema),
  });

  const passwordForm = useForm({
    resolver: yupResolver(passwordSchema),
  });

  // Resend timer effect
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  // Start resend timer
  const startResendTimer = () => {
    setResendTimer(60); // 60 seconds cooldown
  };

  // Handle sending OTP for password reset
  const handleSendPasswordResetOTP = async (data) => {
    setLoading(true);
    try {
      await authAPI.sendPasswordResetOTP(data.email);
      setEmail(data.email);
      setStep('verify-password-otp');
      startResendTimer();
      toast.success('OTP sent to your email!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  // Handle email verification OTP
  const handleVerifyEmailOTP = async (data) => {
    setLoading(true);
    try {
      await authAPI.verifyEmail(email, data.otp);
      setStep('email-verified');
      toast.success('Email verified successfully!');
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  // Handle password reset OTP verification
  const handleVerifyPasswordOTP = async (data) => {
    setLoading(true);
    try {
      await authAPI.verifyOTP(email, data.otp);
      setOtp(data.otp);
      setStep('reset-password');
      toast.success('OTP verified successfully!');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  // Handle password reset
  const handleResetPassword = async (data) => {
    setLoading(true);
    try {
      await authAPI.resetPassword(email, otp, data.password, data.confirmPassword);
      setStep('password-reset-success');
      toast.success('Password reset successful!');
      
      // Redirect to login after 2 seconds
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  // Handle resend OTP
  const handleResendOTP = async () => {
    if (resendTimer > 0) return;
    
    setLoading(true);
    try {
      if (step === 'verify-email') {
        // Resend email verification OTP
        await authAPI.resendEmailVerificationOTP(email);
        toast.success('Verification OTP resent to your email!');
      } else {
        // Resend password reset OTP
        await authAPI.sendPasswordResetOTP(email);
        toast.success('Password reset OTP resent to your email!');
      }
      startResendTimer();
    } catch (error) {
      toast.error('Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  // Get current step configuration
  const getStepConfig = () => {
    switch (step) {
      case 'email':
        return {
          title: 'Forgot Password?',
          subtitle: 'Enter your email address and we\'ll send you an OTP to reset your password.',
          showBackToLogin: true
        };
      case 'verify-email':
        return {
          title: 'Verify Your Email',
          subtitle: `We've sent a 6-digit OTP to ${email} to verify your email address.`,
          showBackToLogin: true
        };
      case 'verify-password-otp':
        return {
          title: 'Enter OTP',
          subtitle: `We've sent a 6-digit OTP to ${email}.`,
          showBackToLogin: true
        };
      case 'reset-password':
        return {
          title: 'Reset Password',
          subtitle: 'Enter your new password below.',
          showBackToLogin: false
        };
      case 'email-verified':
        return {
          title: 'Email Verified!',
          subtitle: 'Your email has been successfully verified. You can now login.',
          showBackToLogin: false
        };
      case 'password-reset-success':
        return {
          title: 'Password Reset Successful!',
          subtitle: 'Your password has been reset successfully. You can now login.',
          showBackToLogin: false
        };
      default:
        return {
          title: 'Authentication',
          subtitle: '',
          showBackToLogin: true
        };
    }
  };

  const config = getStepConfig();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <img src={logo} alt="HEC TCHAD Logo" className="mx-auto h-20 mb-2" />
          </div>

          {/* Email Step - Password Reset */}
          {step === 'email' && (
            <>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">{config.title}</h2>
              <p className="text-gray-600 mb-6">{config.subtitle}</p>

              <form onSubmit={emailForm.handleSubmit(handleSendPasswordResetOTP)} className="space-y-4">
                <div>
                  <div className="relative">
                    <FiMail className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    <input
                      type="email"
                      placeholder="Email Address"
                      className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        emailForm.formState.errors.email ? 'border-red-500' : 'border-gray-300'
                      }`}
                      {...emailForm.register('email')}
                    />
                  </div>
                  {emailForm.formState.errors.email && (
                    <p className="mt-1 text-sm text-red-500">
                      {emailForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  {loading ? 'Sending...' : 'Send OTP'}
                </button>
              </form>
            </>
          )}

          {/* Email Verification Step */}
          {step === 'verify-email' && (
            <>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">{config.title}</h2>
              <p className="text-gray-600 mb-6">{config.subtitle}</p>

              <form onSubmit={otpForm.handleSubmit(handleVerifyEmailOTP)} className="space-y-4">
                <div>
                  <div className="relative">
                    <FiLock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    <input
                      type="text"
                      placeholder="Enter OTP"
                      maxLength={6}
                      className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        otpForm.formState.errors.otp ? 'border-red-500' : 'border-gray-300'
                      }`}
                      {...otpForm.register('otp')}
                    />
                  </div>
                  {otpForm.formState.errors.otp && (
                    <p className="mt-1 text-sm text-red-500">
                      {otpForm.formState.errors.otp.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify Email'}
                </button>
              </form>

              <div className="mt-4 flex justify-between items-center">
                <button
                  onClick={handleResendOTP}
                  disabled={loading || resendTimer > 0}
                  className="text-blue-600 hover:underline text-sm disabled:opacity-50"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
                <Link to="/login" className="text-gray-500 hover:underline text-sm">
                  Back to Login
                </Link>
              </div>
            </>
          )}

          {/* Password Reset OTP Verification Step */}
          {step === 'verify-password-otp' && (
            <>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">{config.title}</h2>
              <p className="text-gray-600 mb-6">{config.subtitle}</p>

              <form onSubmit={otpForm.handleSubmit(handleVerifyPasswordOTP)} className="space-y-4">
                <div>
                  <div className="relative">
                    <FiLock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    <input
                      type="text"
                      placeholder="Enter OTP"
                      maxLength={6}
                      className={`w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        otpForm.formState.errors.otp ? 'border-red-500' : 'border-gray-300'
                      }`}
                      {...otpForm.register('otp')}
                    />
                  </div>
                  {otpForm.formState.errors.otp && (
                    <p className="mt-1 text-sm text-red-500">
                      {otpForm.formState.errors.otp.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </form>

              <div className="mt-4 flex justify-between items-center">
                <button
                  onClick={handleResendOTP}
                  disabled={loading || resendTimer > 0}
                  className="text-blue-600 hover:underline text-sm disabled:opacity-50"
                >
                  {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                </button>
                <Link to="/login" className="text-gray-500 hover:underline text-sm">
                  Back to Login
                </Link>
              </div>
            </>
          )}

          {/* Reset Password Step */}
          {step === 'reset-password' && (
            <>
              <h2 className="text-2xl font-semibold text-gray-800 mb-2">{config.title}</h2>
              <p className="text-gray-600 mb-6">{config.subtitle}</p>

              <form onSubmit={passwordForm.handleSubmit(handleResetPassword)} className="space-y-4">
                <div>
                  <div className="relative">
                    <FiLock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="New Password"
                      className={`w-full pl-10 pr-10 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        passwordForm.formState.errors.password ? 'border-red-500' : 'border-gray-300'
                      }`}
                      {...passwordForm.register('password')}
                    />
                    <span
                      className="absolute right-3 top-3.5 cursor-pointer text-gray-400"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                    </span>
                  </div>
                  {passwordForm.formState.errors.password && (
                    <p className="mt-1 text-sm text-red-500">
                      {passwordForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div>
                  <div className="relative">
                    <FiLock className="absolute left-3 top-3.5 text-gray-400" size={20} />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm New Password"
                      className={`w-full pl-10 pr-10 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                        passwordForm.formState.errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
                      }`}
                      {...passwordForm.register('confirmPassword')}
                    />
                    <span
                      className="absolute right-3 top-3.5 cursor-pointer text-gray-400"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      {showConfirmPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                    </span>
                  </div>
                  {passwordForm.formState.errors.confirmPassword && (
                    <p className="mt-1 text-sm text-red-500">
                      {passwordForm.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all disabled:opacity-50"
                >
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </>
          )}

          {/* Success Steps */}
          {(step === 'email-verified' || step === 'password-reset-success') && (
            <>
              <div className="text-center">
                <FiCheckCircle className="mx-auto text-green-500 mb-4" size={64} />
                <h2 className="text-2xl font-semibold text-gray-800 mb-2">{config.title}</h2>
                <p className="text-gray-600 mb-6">{config.subtitle}</p>
                
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                  <p className="text-green-700 text-sm">
                    Redirecting to login page in a few seconds...
                  </p>
                </div>

                <Link 
                  to="/login" 
                  className="inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-all"
                >
                  Go to Login
                </Link>
              </div>
            </>
          )}

          {/* Back to Login Link */}
          {config.showBackToLogin && (
            <div className="mt-6 text-center">
              <Link to="/login" className="text-blue-600 hover:underline">
                Back to Login
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;