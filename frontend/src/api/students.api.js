import apiClient from './axios.config';

export const studentApi = {
  // Dashboard Data
  getDashboardData: async (timeFilter = 'week') => {
    try {
      const response = await apiClient.get(`/students/dashboard/?period=${timeFilter}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      throw error;
    }
  },

  // Student Profile Management
  getProfile: async () => {
    try {
      const response = await apiClient.get('/students/profile/');
      const data = response.data;
      if (data.data) return data.data;
      if (data.student) return data.student;
      if (data.user) return data.user;
      return data;
    } catch (error) {
      console.error('Error fetching student profile:', error);
      if (error.response?.status === 500) {
        try {
          const fallbackResponse = await apiClient.get('/users/profile/');
          return fallbackResponse.data;
        } catch (fallbackError) {
          console.error('Fallback API also failed:', fallbackError);
        }
      }
      throw error;
    }
  },

  updateProfile: async (profileData) => {
    try {
      const formData = new FormData();
      Object.entries(profileData).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          formData.append(key, value);
        }
      });

      const response = await apiClient.put('/students/profile/update/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error updating student profile:', error);
      // Try alternative endpoint
      if (error.response?.status === 500 || error.response?.status === 404) {
        try {
          const fallbackResponse = await apiClient.put('/users/profile/update/', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });
          return fallbackResponse.data;
        } catch (fallbackError) {
          console.error('Fallback update API also failed:', fallbackError);
        }
      }
      throw error;
    }
  },

  uploadProfilePicture: async (imageFile) => {
    try {
      const formData = new FormData();
      formData.append('profile_picture', imageFile);

      const response = await apiClient.post('/students/profile/picture/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      // Try alternative endpoint
      try {
        const formData = new FormData();
        formData.append('profile_picture', imageFile);
        const fallbackResponse = await apiClient.post('/users/profile/picture/', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return fallbackResponse.data;
      } catch (fallbackError) {
        console.error('Fallback upload API also failed:', fallbackError);
      }
      throw error;
    }
  },

  // Get current user data (alternative endpoint)
  getCurrentUser: async () => {
    try {
      const response = await apiClient.get('/auth/user/');
      return response.data;
    } catch (error) {
      console.error('Error fetching current user:', error);
      throw error;
    }
  },

  // Academic Records
  getGrades: async (semester = null) => {
    try {
      const params = semester ? `?semester=${semester}` : '';
      const response = await apiClient.get(`/students/grades/${params}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching grades:', error);
      throw error;
    }
  },

  getTranscript: async () => {
    try {
      const response = await apiClient.get('/students/transcript/');
      return response.data;
    } catch (error) {
      console.error('Error fetching transcript:', error);
      throw error;
    }
  },

  downloadTranscript: async () => {
    try {
      const response = await apiClient.get('/students/exports/transcript/', {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading transcript:', error);
      throw error;
    }
  },

  // Course Management
  getEnrolledCourses: async () => {
    try {
      const response = await apiClient.get('/students/courses/enrolled/');
      return response.data;
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
      throw error;
    }
  },

  getAvailableCourses: async () => {
    try {
      const response = await apiClient.get('/students/courses/available/');
      return response.data;
    } catch (error) {
      console.error('Error fetching available courses:', error);
      throw error;
    }
  },

  enrollInCourse: async (courseId) => {
    try {
      const response = await apiClient.post(`/students/courses/${courseId}/enroll/`);
      return response.data;
    } catch (error) {
      console.error('Error enrolling in course:', error);
      throw error;
    }
  },

  dropCourse: async (courseId) => {
    try {
      const response = await apiClient.delete(`/students/courses/${courseId}/drop/`);
      return response.data;
    } catch (error) {
      console.error('Error dropping course:', error);
      throw error;
    }
  },

  // Course Recommendations (AI-powered)
  getCourseRecommendations: async () => {
    try {
      const response = await apiClient.get('/students/courses/recommendations/');
      return response.data;
    } catch (error) {
      console.error('Error fetching course recommendations:', error);
      throw error;
    }
  },

  // Performance Analytics
  getPerformanceAnalytics: async (timeRange = '1y') => {
    try {
      const response = await apiClient.get(`/students/analytics/performance/?range=${timeRange}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching performance analytics:', error);
      throw error;
    }
  },

  getStudyRecommendations: async () => {
    try {
      const response = await apiClient.get('/students/analytics/study-recommendations/');
      return response.data;
    } catch (error) {
      console.error('Error fetching study recommendations:', error);
      throw error;
    }
  },

  // Schedule Management
  getSchedule: async (week = null) => {
    try {
      const params = week ? `?week=${week}` : '';
      const response = await apiClient.get(`/students/schedule/${params}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching schedule:', error);
      throw error;
    }
  },

  // Assignments
  getAssignments: async (status = 'all') => {
    try {
      const response = await apiClient.get(`/students/assignments/?status=${status}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching assignments:', error);
      throw error;
    }
  },

  submitAssignment: async (assignmentId, submission) => {
    try {
      const formData = new FormData();
      if (submission.file) {
        formData.append('file', submission.file);
      }
      formData.append('text_submission', submission.text || '');
      formData.append('comments', submission.comments || '');

      const response = await apiClient.post(
        `/students/assignments/${assignmentId}/submit/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error submitting assignment:', error);
      throw error;
    }
  },

  // Payments
  getPaymentHistory: async () => {
    try {
      const response = await apiClient.get('/students/payments/history/');
      return response.data;
    } catch (error) {
      console.error('Error fetching payment history:', error);
      throw error;
    }
  },

  getPendingPayments: async () => {
    try {
      const response = await apiClient.get('/students/payments/pending/');
      return response.data;
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      throw error;
    }
  },

  initiatePayment: async (paymentData) => {
    try {
      const response = await apiClient.post('/students/payments/initiate/', paymentData);
      return response.data;
    } catch (error) {
      console.error('Error initiating payment:', error);
      throw error;
    }
  },

  // Financial Aid
  getFinancialAidStatus: async () => {
    try {
      const response = await apiClient.get('/students/financial-aid/status/');
      return response.data;
    } catch (error) {
      console.error('Error fetching financial aid status:', error);
      throw error;
    }
  },

  applyForFinancialAid: async (applicationData) => {
    try {
      const response = await apiClient.post('/students/financial-aid/apply/', applicationData);
      return response.data;
    } catch (error) {
      console.error('Error applying for financial aid:', error);
      throw error;
    }
  },

  // Notifications
  getNotifications: async (unreadOnly = false) => {
    try {
      const params = unreadOnly ? '?unread_only=true' : '';
      const response = await apiClient.get(`/students/notifications/${params}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  },

  markNotificationAsRead: async (notificationId) => {
    try {
      const response = await apiClient.patch(`/students/notifications/${notificationId}/read/`);
      return response.data;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  },

  markAllNotificationsAsRead: async () => {
    try {
      const response = await apiClient.patch('/students/notifications/mark-all-read/');
      return response.data;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  },

  // Library & Resources
  getLibraryResources: async (query = '', category = '') => {
    try {
      const params = new URLSearchParams();
      if (query) params.append('search', query);
      if (category) params.append('category', category);
      
      const response = await apiClient.get(`/students/library/resources/?${params}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching library resources:', error);
      throw error;
    }
  },

  downloadResource: async (resourceId) => {
    try {
      const response = await apiClient.get(`/students/library/resources/${resourceId}/download/`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading resource:', error);
      throw error;
    }
  },

  // Attendance
  getAttendanceReport: async (courseId = null) => {
    try {
      const params = courseId ? `?course_id=${courseId}` : '';
      const response = await apiClient.get(`/students/attendance/${params}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching attendance report:', error);
      throw error;
    }
  },

  // Reports
  generateReport: async (reportType, parameters = {}) => {
    try {
      const response = await apiClient.post('/students/reports/generate/', {
        report_type: reportType,
        parameters,
      });
      return response.data;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  },

  downloadReport: async (reportId) => {
    try {
      const response = await apiClient.get(`/students/reports/${reportId}/download/`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading report:', error);
      throw error;
    }
  },

  // Debug helper function to test different endpoints
  testProfileEndpoints: async () => {
    const endpoints = [
      '/students/profile/',
      '/users/profile/',
      '/auth/user/',
      '/api/students/profile/',
      '/api/users/profile/',
      '/api/auth/user/'
    ];

    const results = {};

    for (const endpoint of endpoints) {
      try {
        const response = await apiClient.get(endpoint);
        results[endpoint] = {
          status: 'success',
          data: response.data,
          statusCode: response.status
        };
        console.log(`✅ ${endpoint} - Success:`, response.data);
      } catch (error) {
        results[endpoint] = {
          status: 'error',
          error: error.response?.data || error.message,
          statusCode: error.response?.status
        };
        console.log(`❌ ${endpoint} - Error:`, error.response?.status, error.response?.data);
      }
    }

    return results;
  }
};