// src/api/admin.api.js
import axiosInstance from './axios.config';

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
};

export const adminAPI = {
  // ─── Dashboard ──────────────────────────────────────────────────────────────
  getDashboardStats: () =>
    axiosInstance.get('analytics/admin-dashboard/stats/')
      .then(res => res.data),

  getEnrollmentPredictions: () =>
    axiosInstance.get('analytics/admin-dashboard/enrollment_predictions/')
      .then(res => res.data),

  getRiskStudents: () =>
    axiosInstance.get('analytics/admin-dashboard/risk_students/')
      .then(res => res.data),

  getUsers: async (params = {}) => {
    const { data } = await axiosInstance.get('/auth/admin/users/', { params });
    return normalizeList(data);
  },

  getUserStats: () =>
    axiosInstance.get('/auth/admin/users/stats/')
      .then(res => res.data),

  createUser: (userData) =>
    axiosInstance.post('/auth/admin/users/', userData)
      .then(res => res.data),

  updateUser: (userId, userData) =>
    axiosInstance.patch(`/auth/admin/users/${userId}/`, userData)
      .then(res => res.data),

  deleteUser: (userId) =>
    axiosInstance.delete(`/auth/admin/users/${userId}/`)
      .then(res => res.data),

  toggleUserStatus: (userId) =>
    axiosInstance.post(`/auth/admin/users/${userId}/toggle_status/`)
      .then(res => res.data),

  bulkAction: (userIds, action) =>
    axiosInstance.post('/auth/admin/users/bulk_action/', {
      user_ids: userIds,
      action
    }).then(res => res.data),

  importUsers: (file, sendCredentials = true) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('send_credentials', sendCredentials);
    return axiosInstance.post('/auth/admin/users/import_users/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },

  // ─── Communications ─────────────────────────────────────────────────────────
  getMessages: (params = {}) =>
    axiosInstance.get('/communications/messages/', { params })
      .then(res => res.data),

  sendMessage: (messageData) =>
    axiosInstance.post('/communications/messages/', messageData)
      .then(res => res.data),

  updateMessage: (messageId, messageData) =>
    axiosInstance.put(`/communications/update_message/${messageId}/`, messageData)
      .then(res => res.data),

  deleteMessage: (messageId) =>
    axiosInstance.delete(`/communications/delete_message/${messageId}/`)
      .then(res => res.data),

  getAnnouncements: (params = {}) =>
    axiosInstance.get('/communications/announcements/', { params })
      .then(res => res.data),

  createAnnouncement: (announcementData) =>
    axiosInstance.post('/communications/create_announcement/', announcementData)
      .then(res => res.data),

  updateAnnouncement: (announcementId, announcementData) =>
    axiosInstance.patch(`/communications/announcements/${announcementId}/`, announcementData)
      .then(res => res.data),

  deleteAnnouncement: (announcementId) =>
    axiosInstance.delete(`/communications/announcements/${announcementId}/`)
      .then(res => res.data),

  getCommunicationStats: () =>
    axiosInstance.get('/communications/communication_stats/')
      .then(res => res.data),

  getChatbotStats: () =>
    axiosInstance.get('/communications/chatbot_stats/')
      .then(res => res.data),

  sendChatMessage: (message) =>
    axiosInstance.post('/communications/send_chat_message/', { message })
      .then(res => res.data),

  getMessageStatistics: (params = {}) =>
    axiosInstance.get('/communications/message_statistics/', { params })
      .then(res => res.data),

  sendChatbotQuery: ({ query }) =>
    axiosInstance.post('/communications/chatbot/ask/', { query })
      .then(res => res.data),

  // ─── System Settings, AI/ML, Reports, Courses... ────────────────────
  getSystemSettings: () =>
    axiosInstance.get('/admin/settings/')
      .then(res => res.data),

  updateSystemSettings: (settings) =>
    axiosInstance.patch('/admin/settings/', settings)
      .then(res => res.data),

  getPerformanceAnalytics: () =>
    axiosInstance.get('/admin/analytics/performance/')
      .then(res => res.data),

  getCourseRecommendations: (studentId) =>
    axiosInstance.get(`/admin/analytics/recommendations/${studentId}/`)
      .then(res => res.data),

  generateReport: (type, params) =>
    axiosInstance.post('/admin/reports/generate/', { report_type: type, ...params })
      .then(res => res.data),

  exportData: (dataType, format) =>
    axiosInstance.get(`/admin/export/${dataType}/`, {
      params: { format },
      responseType: 'blob'
    }).then(res => res.data),

  getCourses: (params) =>
    axiosInstance.get('/admin/courses/', { params })
      .then(res => res.data),

  createCourse: (courseData) =>
    axiosInstance.post('/admin/courses/', courseData)
      .then(res => res.data),

  updateCourse: (id, data) =>
    axiosInstance.patch(`/admin/courses/${id}/`, data)
      .then(res => res.data),

  deleteCourse: (id) =>
    axiosInstance.delete(`/admin/courses/${id}/`)
      .then(res => res.data),

  getCourseEnrollments: (params = {}) =>
    axiosInstance.get('/courses/enrollments/', { params })
      .then(res => res.data),
};