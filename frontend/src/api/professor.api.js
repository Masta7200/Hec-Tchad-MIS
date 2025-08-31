// src/api/professor.api.js
import axiosInstance from './axios.config';

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.results)) return data.results;
  return [];
};

export const professorAPI = {
  // ─── Dashboard & Overview ───────────────────────────────────────────────────
  getDashboardStats: () =>
    axiosInstance.get('/professor/dashboard/stats/')
      .then(res => res.data),

  getDashboardData: () =>
    axiosInstance.get('/professor/dashboard/')
      .then(res => res.data),

  getProfessorCourses: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/courses/', { params });
    return normalizeList(data);
  },

  getCourseDetails: (courseId) =>
    axiosInstance.get(`/professor/courses/${courseId}/`)
      .then(res => res.data),

  updateCourse: (courseId, courseData) =>
    axiosInstance.patch(`/professor/courses/${courseId}/`, courseData)
      .then(res => res.data),

  getCourseStudents: (courseId) =>
    axiosInstance.get(`/professor/courses/${courseId}/students/`)
      .then(res => res.data),

  getCourseAnalytics: (courseId) =>
    axiosInstance.get(`/professor/courses/${courseId}/analytics/`)
      .then(res => res.data),

  getGrades: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/grades/', { params });
    return normalizeList(data);
  },
   exportCourses: (format = 'csv', filters = {}) =>
    axiosInstance.get('/professor/courses/export/', {
      params: { format, ...filters },
      responseType: 'blob'
    }).then(res => res.data),

  updateGrade: (gradeId, gradeData) =>
    axiosInstance.patch(`/professor/grades/${gradeId}/`, gradeData)
      .then(res => res.data),

  
  createGrade: (gradeData) =>
    axiosInstance.post('/professor/grades/', gradeData)
      .then(res => res.data),

  bulkUploadGrades: (file, courseId) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('course_id', courseId);
    return axiosInstance.post('/professor/grades/bulk-upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },

  exportGrades: (format = 'csv', filters = {}) =>
    axiosInstance.get('/professor/grades/export/', {
      params: { format, ...filters },
      responseType: 'blob'
    }).then(res => res.data),

  getGradeAnalytics: (params = {}) =>
    axiosInstance.get('/professor/grades/analytics/', { params })
      .then(res => res.data),

  getStudents: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/students/', { params });
    return normalizeList(data);
  },

  getStudentProfile: (studentId) =>
    axiosInstance.get(`/professor/students/${studentId}/`)
      .then(res => res.data),

  getStudentGrades: (studentId, params = {}) =>
    axiosInstance.get(`/professor/students/${studentId}/grades/`, { params })
      .then(res => res.data),

  getStudentPerformance: (studentId) =>
    axiosInstance.get(`/professor/students/${studentId}/performance/`)
      .then(res => res.data),

  updateStudentRecord: (studentId, recordData) =>
    axiosInstance.patch(`/professor/students/${studentId}/`, recordData)
      .then(res => res.data),

  getExaminations: async (params = {}) => {
    const { data } = await axiosInstance.get('/examinations/examinations/', { params });
    return normalizeList(data);
  },
  

  createExamination: (examData) =>
    axiosInstance.post('/examinations/examinations/', examData)
      .then(res => res.data),

  updateExamination: (examId, examData) =>
    axiosInstance.patch(`/examinations/examinations/${examId}/`, examData)
      .then(res => res.data),

  deleteExamination: (examId) =>
    axiosInstance.delete(`/examinations/examinations/${examId}/`)
      .then(res => res.data),

  getExamSubmissions: (examId, params = {}) =>
    axiosInstance.get(`/examinations/examinations/${examId}/submissions/`, { params })
      .then(res => res.data),

  getSubmissionDetails: (submissionId) =>
    axiosInstance.get(`/examinations/submissions/${submissionId}/`)
      .then(res => res.data),

  gradeSubmission: (submissionId, gradeData) =>
    axiosInstance.post(`/examinations/submissions/${submissionId}/grade/`, gradeData)
      .then(res => res.data),

  // ─── Schedule Management ────────────────────────────────────────────────────
  getSchedule: (params = {}) =>
    axiosInstance.get('/professor/schedule/', { params })
      .then(res => res.data),

  getUpcomingClasses: () =>
    axiosInstance.get('/professor/schedule/upcoming/')
      .then(res => res.data),

  updateClassSchedule: (classId, scheduleData) =>
    axiosInstance.patch(`/professor/schedule/${classId}/`, scheduleData)
      .then(res => res.data),

  getMessages: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/messages/', { params });
    return normalizeList(data);
  },

  sendMessage: (messageData) =>
    axiosInstance.post('/professor/messages/', messageData)
      .then(res => res.data),

  replyToMessage: (messageId, replyData) =>
    axiosInstance.post(`/professor/messages/${messageId}/reply/`, replyData)
      .then(res => res.data),

  markMessageAsRead: (messageId) =>
    axiosInstance.patch(`/professor/messages/${messageId}/`, { is_read: true })
      .then(res => res.data),

  getAnnouncements: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/announcements/', { params });
    return normalizeList(data);
  },

  createAnnouncement: (announcementData) =>
    axiosInstance.post('/professor/announcements/', announcementData)
      .then(res => res.data),

  updateAnnouncement: (announcementId, announcementData) =>
    axiosInstance.patch(`/professor/announcements/${announcementId}/`, announcementData)
      .then(res => res.data),

  deleteAnnouncement: (announcementId) =>
    axiosInstance.delete(`/professor/announcements/${announcementId}/`)
      .then(res => res.data),

  // ─── Analytics & AI Features ────────────────────────────────────────────────
  getPerformanceAnalytics: (params = {}) =>
    axiosInstance.get('/professor/analytics/performance/', { params })
      .then(res => res.data),

  getStudentPredictions: (params = {}) =>
    axiosInstance.get('/professor/analytics/predictions/', { params })
      .then(res => res.data),

  getCourseRecommendations: (studentId) =>
    axiosInstance.get(`/professor/analytics/recommendations/${studentId}/`)
      .then(res => res.data),

  getEngagementAnalytics: (courseId) =>
    axiosInstance.get(`/professor/analytics/engagement/${courseId}/`)
      .then(res => res.data),

  generateReport: (reportType, params) =>
    axiosInstance.post('/professor/reports/generate/', { 
      report_type: reportType, 
      ...params 
    }).then(res => res.data),

  generateTranscript: (studentId, transcriptType = 'official') =>
    axiosInstance.post('/professor/transcripts/generate/', {
      student_id: studentId,
      transcript_type: transcriptType
    }).then(res => res.data),

  getReports: async (params = {}) => {
    const { data } = await axiosInstance.get('/professor/reports/', { params });
    return normalizeList(data);
  },

  downloadReport: (reportId) =>
    axiosInstance.get(`/professor/reports/${reportId}/download/`, {
      responseType: 'blob'
    }).then(res => res.data),

  // ─── Notifications ──────────────────────────────────────────────────────────
  getNotifications: (params = {}) =>
    axiosInstance.get('/professor/notifications/', { params })
      .then(res => res.data),

  markNotificationAsRead: (notificationId) =>
    axiosInstance.patch(`/professor/notifications/${notificationId}/`, { is_read: true })
      .then(res => res.data),

  markAllNotificationsAsRead: () =>
    axiosInstance.post('/professor/notifications/mark-all-read/')
      .then(res => res.data),

  // ─── Profile & Settings ─────────────────────────────────────────────────────
  getProfile: () =>
    axiosInstance.get('/professor/profile/')
      .then(res => res.data),

  updateProfile: (profileData) =>
    axiosInstance.patch('/professor/profile/', profileData)
      .then(res => res.data),

  changePassword: (passwordData) =>
    axiosInstance.post('/professor/change-password/', passwordData)
      .then(res => res.data),

  downloadGradeTemplate: () =>
    axiosInstance.get('/professor/grades/template/', {
      responseType: 'blob'
    }).then(res => res.data),

  validateBulkUpload: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return axiosInstance.post('/professor/grades/validate-upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }).then(res => res.data);
  },

  getSystemStats: () =>
    axiosInstance.get('/professor/stats/')
      .then(res => res.data),
};

export const getProfessorDashboard = professorAPI.getDashboardData;
export const getProfessorCourses = professorAPI.getProfessorCourses;
export const updateGrade = professorAPI.updateGrade;

// Default export
export default professorAPI;