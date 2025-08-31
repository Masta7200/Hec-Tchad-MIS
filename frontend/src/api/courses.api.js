// src/services/courseApi.js
import axiosInstance from './axios.config';

export const courseManagementAPI = {
  // Get courses with filters
  getCourses: async (params = {}) => {
    try {
      const response = await axiosInstance.get('/courses/courses/', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }
  },

  // Get single course by ID
  getCourse: async (courseId) => {
    try {
      const response = await axiosInstance.get(`/courses/courses/${courseId}/`);
      return response.data;
    } catch (error) {
      console.error('Error fetching course:', error);
      throw error;
    }
  },

  // Create course
  createCourse: async (courseData) => {
    try {
      console.log('Sending course data:', courseData); // Debug log
      const response = await axiosInstance.post('/courses/courses/', courseData);
      return response.data;
    } catch (error) {
      console.error('Error creating course:', error);
      console.error('Error response:', error.response?.data); // Debug log
      console.error('Error status:', error.response?.status); // Debug log
      throw error;
    }
  },

  // Update course
  updateCourse: async (courseId, courseData) => {
    try {
      const response = await axiosInstance.put(`/courses/courses/${courseId}/`, courseData);
      return response.data;
    } catch (error) {
      console.error('Error updating course:', error);
      throw error;
    }
  },

  // Delete course
  deleteCourse: async (courseId) => {
    try {
      const response = await axiosInstance.delete(`/courses/courses/${courseId}/`);
      return response.data;
    } catch (error) {
      console.error('Error deleting course:', error);
      throw error;
    }
  },

  // Duplicate course
  duplicateCourse: async (courseId, data = {}) => {
    try {
      const response = await axiosInstance.post(`/courses/courses/${courseId}/duplicate/`, data);
      return response.data;
    } catch (error) {
      console.error('Error duplicating course:', error);
      throw error;
    }
  },

  // Enroll students
  enrollStudents: async (courseId, studentIds) => {
    try {
      const response = await axiosInstance.post(`/courses/courses/${courseId}/enroll_students/`, {
        student_ids: studentIds
      });
      return response.data;
    } catch (error) {
      console.error('Error enrolling students:', error);
      throw error;
    }
  },

  // Get course statistics
  getCourseStats: async () => {
    try {
      const response = await axiosInstance.get('/courses/courses/statistics/');
      return response.data;
    } catch (error) {
      console.error('Error fetching course statistics:', error);
      throw error;
    }
  },

  // Get professors list (using your correct endpoints)
  getProfessors: async () => {
    try {
      console.log('Trying auth/professors/ endpoint...');
      
      // Option 1: Use the dedicated professors endpoint
      const response = await axiosInstance.get('/auth/professors/');
      console.log('Successfully fetched from auth/professors/');
      return response.data;
    } catch (error) {
      console.log('Professors endpoint failed, trying users with role filter...');
      
      // Option 2: Use the users endpoint with role filter
      try {
        const response = await axiosInstance.get('/auth/users/', {
          params: { role: 'PROFESSOR' }
        });
        console.log('Successfully fetched from auth/users/ with role filter');
        return response.data;
      } catch (error2) {
        console.log('Users endpoint failed, trying admin endpoint...');
        
        // Option 3: Use the admin users endpoint with role filter
        try {
          const response = await axiosInstance.get('/auth/admin/users/', {
            params: { role: 'PROFESSOR' }
          });
          console.log('Successfully fetched from auth/admin/users/');
          return response.data;
        } catch (error3) {
          console.log('All endpoints failed, using dummy professors');
          
          // Fallback: Return dummy professors for testing
          return Promise.resolve({
            results: [
              { 
                id: 1, 
                first_name: 'Dr. John', 
                last_name: 'Smith', 
                username: 'john.smith', 
                email: 'john.smith@university.edu',
                role: 'PROFESSOR',
                user_id: 'PROF001'
              },
              { 
                id: 2, 
                first_name: 'Prof. Sarah', 
                last_name: 'Johnson', 
                username: 'sarah.johnson', 
                email: 'sarah.johnson@university.edu',
                role: 'PROFESSOR',
                user_id: 'PROF002'
              }
            ]
          });
        }
      }
    }
  },

  // Alternative method if you want to get all users and filter
  getAllUsers: async () => {
    try {
      const response = await axiosInstance.get('/auth/users/');
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get departments list (hardcoded for now, can be made dynamic later)
  getDepartments: async () => {
    try {
      // If you have a departments endpoint in the future
      // const response = await axiosInstance.get('/courses/departments/');
      // return response.data;
      
      // For now, return hardcoded departments
      return Promise.resolve([
        'Computer Science',
        'Business Administration',
        'Engineering',
      ]);
    } catch (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
  },

  // Search courses
  searchCourses: async (query) => {
    try {
      const response = await axiosInstance.get('/courses/courses/search/', {
        params: { q: query }
      });
      return response.data;
    } catch (error) {
      console.error('Error searching courses:', error);
      throw error;
    }
  },

  // Get course enrollment details
  getCourseEnrollment: async (courseId) => {
    try {
      const response = await axiosInstance.get(`/courses/courses/${courseId}/enrollment/`);
      return response.data;
    } catch (error) {
      console.error('Error fetching course enrollment:', error);
      throw error;
    }
  },

  // Upload course materials
  uploadCourseMaterial: async (courseId, formData) => {
    try {
      const response = await axiosInstance.post(
        `/courses/courses/${courseId}/materials/`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error uploading course material:', error);
      throw error;
    }
  },

  // Export courses data
  exportCourses: async (format = 'csv') => {
    try {
      const response = await axiosInstance.get('/courses/courses/export/', {
        params: { format },
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error exporting courses:', error);
      throw error;
    }
  }
};