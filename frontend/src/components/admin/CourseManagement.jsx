import React, { useState, useEffect } from 'react';
import { 
  Search, Filter, Plus, Edit2, Trash2, Calendar, Clock,
  Users, BookOpen, BarChart3, DollarSign, AlertCircle,
  ChevronRight, Eye, Copy, Archive, CheckCircle, XCircle,
  FileText, Video, Download, Upload, Star, TrendingUp,
  Brain, Activity, Award
} from 'lucide-react';

import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { courseManagementAPI } from '../../api/courses.api';

// Validation schema - updated with all required fields
const courseSchema = yup.object({
  course_code: yup.string().required('Course code is required'),
  course_name: yup.string().required('Course name is required'),
  department: yup.string().required('Department is required'),
  credits: yup.number().positive('Credits must be positive').min(1).max(6).required('Credits are required'),
  max_students: yup.number().positive('Max students must be positive').min(1).required('Maximum students is required'),
  professor: yup.string().required('Professor is required'),
  start_date: yup.date().required('Start date is required'),
  end_date: yup.date().min(yup.ref('start_date'), 'End date must be after start date').required('End date is required'),
  tuition_fee: yup.number().min(0, 'Tuition fee cannot be negative').required('Tuition fee is required'),
  description: yup.string().required('Description is required'),
  semester: yup.string().required('Semester is required'),
  academic_year: yup.string().required('Academic year is required')
});

const CourseManagement = () => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('details');
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [courseSchedules, setCourseSchedules] = useState([]);
  const [stats, setStats] = useState({
    totalCourses: 0,
    activeCourses: 0,
    totalStudents: 0,
    totalRevenue: 0,
    averageRating: 0
  });

  const [professors, setProfessors] = useState([]);
  const [departments, setDepartments] = useState([
    'Computer Science',
    'Business Administration', 
    'Engineering',
    
  ]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(courseSchema)
  });

  // Fetch courses and statistics on component mount
  useEffect(() => {
    fetchCourses();
    fetchCourseStats();
    fetchProfessors();
    fetchDepartments();
  }, []);

  // Helper function to get professor display name
  const getProfessorDisplayName = (professor) => {
    // Handle different professor data formats
    if (typeof professor === 'number') {
      // If it's a professor ID, find the professor in our list
      const prof = professors.find(p => p.id === professor || p.user_id === professor);
      if (prof) {
        return prof.first_name && prof.last_name 
          ? `${prof.first_name} ${prof.last_name}`
          : prof.username || prof.email || prof.user_id;
      }
      return `Professor ID: ${professor}`;
    }
    
    if (typeof professor === 'string') {
      // If it's a string ID, try to find the professor
      const profId = parseInt(professor);
      const prof = professors.find(p => p.id === profId || p.user_id === profId);
      if (prof) {
        return prof.first_name && prof.last_name 
          ? `${prof.first_name} ${prof.last_name}`
          : prof.username || prof.email || prof.user_id;
      }
      return professor;
    }
    
    if (professor && typeof professor === 'object') {
      // If it's a professor object
      return professor.first_name && professor.last_name 
        ? `${professor.first_name} ${professor.last_name}`
        : professor.username || professor.email || professor.user_id || professor.id;
    }
    
    return 'Unknown Professor';
  };

  const fetchProfessors = async () => {
    try {
      console.log('Attempting to fetch professors...');
      const response = await courseManagementAPI.getProfessors();
      let professorsList = response.results || response;
      
      console.log('Users data received:', professorsList);
      
      // Filter users who are professors
      if (professorsList.length > 0) {
        const sampleUser = professorsList[0];
        console.log('Sample user structure:', sampleUser);
        
        // Filter by role field (adjust based on your User model)
        professorsList = professorsList.filter(user => {
          return user.role === 'PROFESSOR' || 
                 user.role === 'professor' ||
                 user.user_type === 'PROFESSOR' ||
                 user.user_type === 'professor' ||
                 // Fallback: if no role field, check if is_staff (temporary)
                 (user.is_staff === true && !user.role);
        });
        
        console.log('Filtered professors:', professorsList);
      }
      
      setProfessors(professorsList);
      console.log('Final professors list set:', professorsList);
    } catch (error) {
      console.error('Error fetching professors:', error);
      // Fallback to empty array - the API will provide dummy data if needed
      setProfessors([]);
    }
  };

  const fetchDepartments = async () => {
    try {
      
      const hardcodedDepartments = [
        'Computer Science',
        'Business Administration', 
        'Engineering',
        
      ];
      setDepartments(hardcodedDepartments);
      console.log('Using hardcoded departments:', hardcodedDepartments);
    } catch (error) {
      console.error('Error setting departments:', error);
      // Keep default departments if this fails
    }
  };

  const fetchCourses = async (params = {}) => {
    setLoading(true);
    try {
      const response = await courseManagementAPI.getCourses(params);
      setCourses(response.results || response);
      setFilteredCourses(response.results || response);
    } catch (error) {
      console.error('Error fetching courses:', error);
      toast.error('Failed to fetch courses');
      // Fallback to empty array
      setCourses([]);
      setFilteredCourses([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseStats = async () => {
    try {
      const statsData = await courseManagementAPI.getCourseStats();
      setStats({
        totalCourses: statsData.total_courses || 0,
        activeCourses: statsData.active_courses || 0,
        totalStudents: statsData.total_students || 0,
        totalRevenue: statsData.total_revenue || 0,
        averageRating: statsData.average_rating || 0
      });
    } catch (error) {
      console.error('Error fetching statistics:', error);
      // Keep default stats if API fails
    }
  };

  // Filter courses locally (you might want to move this to API)
  useEffect(() => {
    let filtered = courses;
    
    if (selectedDepartment !== 'all') {
      filtered = filtered.filter(course => course.department === selectedDepartment);
    }
    
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(course => course.status === selectedStatus);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(course => 
        course.course_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.course_code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.professor?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredCourses(filtered);
  }, [selectedDepartment, selectedStatus, searchQuery, courses]);

  const handleAddCourse = () => {
    setModalMode('add');
    setSelectedCourse(null);
    reset({
      course_code: '',
      course_name: '',
      department: '',
      credits: '',
      max_students: '',
      professor: '',
      start_date: '',
      end_date: '',
      tuition_fee: '',
      description: '',
      semester: '',
      academic_year: ''
    });
    setCourseSchedules([]);
    setShowModal(true);
  };

  const handleEditCourse = (course) => {
    setModalMode('edit');
    setSelectedCourse(course);
    setValue('course_code', course.course_code);
    setValue('course_name', course.course_name);
    setValue('department', course.department);
    setValue('credits', course.credits);
    setValue('max_students', course.max_students);
    // Handle professor - could be ID or object
    setValue('professor', course.professor_id || course.professor?.id || course.professor);
    setValue('start_date', course.start_date);
    setValue('end_date', course.end_date);
    setValue('tuition_fee', course.tuition_fee);
    setValue('description', course.description);
    setValue('semester', course.semester || 'FALL');
    setValue('academic_year', course.academic_year || new Date().getFullYear().toString());
    setCourseSchedules(course.schedule || []);
    setShowModal(true);
  };

  const handleViewCourse = (course) => {
    setModalMode('view');
    setSelectedCourse(course);
    setActiveTab('details');
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    if (courseSchedules.length === 0) {
      toast.error('Please add at least one schedule');
      return;
    }

    setLoading(true);
    try {
      // Format dates properly (YYYY-MM-DD)
      const formatDate = (dateStr) => {
        if (!dateStr) return null;
        const date = new Date(dateStr);
        return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
      };

      console.log('Raw form data:', data);
      console.log('Selected professor from form:', data.professor);
      console.log('Course schedules before processing:', courseSchedules);
      
      // Format the data according to your API expectations
      const courseData = {
        course_code: data.course_code?.trim(),
        course_name: data.course_name?.trim(),
        department: data.department,
        credits: parseInt(data.credits),
        max_students: parseInt(data.max_students),
        professor: data.professor && data.professor !== '' ? parseInt(data.professor) : null,
        start_date: formatDate(data.start_date),
        end_date: formatDate(data.end_date),
        tuition_fee: parseFloat(data.tuition_fee),
        description: data.description?.trim(),
        // Remove schedules from main course data - they should be created separately
        semester: data.semester || 'FALL',
        academic_year: data.academic_year || new Date().getFullYear().toString(),
        status: 'active',
        enrolled_students: 0,
      };

      console.log('Processed course data:', courseData);
      console.log('Schedules to be created separately:', courseSchedules);

      // Remove any undefined or null values
      Object.keys(courseData).forEach(key => {
        if (courseData[key] === undefined || courseData[key] === null || courseData[key] === '') {
          delete courseData[key];
        }
      });

      console.log('Submitting course data:', courseData); // Debug log

      if (modalMode === 'add') {
        const result = await courseManagementAPI.createCourse(courseData);
        console.log('Course created successfully:', result);
        
        // If course was created successfully and we have schedules, create them
        if (result && result.id && courseSchedules.length > 0) {
          try {
            for (const schedule of courseSchedules) {
              const scheduleData = {
                course: result.id, // Link to the created course
                day: schedule.day,
                start_time: schedule.start_time,
                end_time: schedule.end_time,
                room: schedule.room
              };
              console.log('Creating schedule:', scheduleData);
              await courseManagementAPI.createSchedule(scheduleData);
            }
            console.log('All schedules created successfully');
          } catch (scheduleError) {
            console.error('Error creating schedules:', scheduleError);
            toast.warning('Course created but some schedules failed to save');
          }
        }
        
        toast.success('Course created successfully');
        
        // Reset form after successful creation
        reset();
        setCourseSchedules([]);
      } else {
        const result = await courseManagementAPI.updateCourse(selectedCourse.id, courseData);
        console.log('Course updated successfully:', result);
        toast.success('Course updated successfully');
      }
      
      setShowModal(false);
      fetchCourses();
      fetchCourseStats();
    } catch (error) {
      console.error('Error saving course:', error);
      console.error('Error response data:', error.response?.data);
      
      // More detailed error messages
      if (error.response?.data) {
        const errorData = error.response.data;
        if (typeof errorData === 'object' && errorData !== null) {
          // Handle field-specific errors
          const errorMessages = [];
          Object.entries(errorData).forEach(([field, messages]) => {
            if (Array.isArray(messages)) {
              errorMessages.push(`${field}: ${messages.join(', ')}`);
            } else if (typeof messages === 'string') {
              errorMessages.push(`${field}: ${messages}`);
            } else {
              errorMessages.push(`${field}: ${JSON.stringify(messages)}`);
            }
          });
          
          if (errorMessages.length > 0) {
            toast.error(`Validation errors:\n${errorMessages.join('\n')}`);
          } else {
            toast.error('Unknown validation error occurred');
          }
        } else {
          toast.error(errorData.toString());
        }
      } else {
        toast.error(error.message || 'Operation failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      try {
        await courseManagementAPI.deleteCourse(courseId);
        toast.success('Course deleted successfully');
        fetchCourses();
        fetchCourseStats();
      } catch (error) {
        console.error('Error deleting course:', error);
        toast.error('Failed to delete course');
      }
    }
  };

  const handleDuplicateCourse = async (course) => {
    try {
      const duplicateData = {
        course_name: `${course.course_name} (Copy)`,
        course_code: `${course.course_code}_COPY`,
        department: course.department,
        credits: course.credits,
        max_students: course.max_students,
        tuition_fee: course.tuition_fee,
        description: course.description,
        schedule: course.schedule || []
      };
      
      await courseManagementAPI.duplicateCourse(course.id, duplicateData);
      toast.success('Course duplicated successfully');
      fetchCourses();
      fetchCourseStats();
    } catch (error) {
      console.error('Error duplicating course:', error);
      toast.error('Failed to duplicate course');
    }
  };

  const handleEnrollStudents = async (courseId, studentIds) => {
    try {
      await courseManagementAPI.enrollStudents(courseId, studentIds);
      toast.success('Students enrolled successfully');
      fetchCourses();
      fetchCourseStats();
    } catch (error) {
      console.error('Error enrolling students:', error);
      toast.error('Failed to enroll students');
    }
  };

  const handleAddSchedule = (schedule) => {
    setCourseSchedules([...courseSchedules, schedule]);
    setShowScheduleModal(false);
  };

  const handleRemoveSchedule = (index) => {
    setCourseSchedules(courseSchedules.filter((_, i) => i !== index));
  };

  // Search with API filters
  const handleSearch = () => {
    const params = {};
    if (selectedDepartment !== 'all') params.department = selectedDepartment;
    if (selectedStatus !== 'all') params.status = selectedStatus;
    if (searchQuery) params.search = searchQuery;
    
    fetchCourses(params);
  };

  // AI Course Recommendation Component
  const AIRecommendations = ({ course }) => (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-4 mt-4">
      <div className="flex items-start gap-3">
        <Brain className="text-purple-600 mt-1" size={20} />
        <div className="flex-1">
          <h5 className="font-medium text-gray-900 mb-2">AI Insights</h5>
          <div className="space-y-2 text-sm">
            <p className="text-gray-700">
              • Optimal class size based on historical data: <span className="font-medium">35-40 students</span>
            </p>
            <p className="text-gray-700">
              • Recommended prerequisites: <span className="font-medium">Basic Mathematics, Introduction to Computing</span>
            </p>
            <p className="text-gray-700">
              • Predicted completion rate: <span className="font-medium">82%</span> (5% above average)
            </p>
            <p className="text-gray-700">
              • Best performing time slots: <span className="font-medium">Morning sessions (9-11 AM)</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const CourseModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b border-gray-200 z-10">
          <h3 className="text-xl font-semibold">
            {modalMode === 'add' ? 'Add New Course' : 
             modalMode === 'edit' ? 'Edit Course' : 'Course Details'}
          </h3>
        </div>

        {modalMode === 'view' ? (
          <div className="p-6">
            {/* Course View Tabs */}
            <div className="border-b border-gray-200 mb-6">
              <nav className="flex space-x-8">
                {['details', 'students', 'schedule', 'materials', 'analytics'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-2 px-1 border-b-2 font-medium text-sm capitalize ${
                      activeTab === tab
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            {activeTab === 'details' && (
              <div className="space-y-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-2xl font-bold text-gray-900">
                      {selectedCourse.course_name}
                    </h4>
                    <p className="text-gray-600 mt-1">{selectedCourse.course_code}</p>
                    <div className="flex items-center gap-4 mt-3">
                      <span className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${
                        selectedCourse.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {selectedCourse.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                      <div className="flex items-center gap-1">
                        <Star className="text-yellow-400 fill-current" size={16} />
                        <span className="text-sm font-medium">{selectedCourse.rating || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900">
                      CFA {selectedCourse.tuition_fee?.toLocaleString() || '0'}
                    </p>
                    <p className="text-sm text-gray-600">{selectedCourse.credits} Credits</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Department</p>
                    <p className="font-medium">{selectedCourse.department}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Professor</p>
                    <p className="font-medium">{getProfessorDisplayName(selectedCourse.professor)}</p>
                    <p className="text-xs text-gray-400">
                      Raw: {JSON.stringify(selectedCourse.professor)} | Type: {typeof selectedCourse.professor}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Duration</p>
                    <p className="font-medium">
                      {selectedCourse.start_date ? new Date(selectedCourse.start_date).toLocaleDateString() : 'N/A'} - {selectedCourse.end_date ? new Date(selectedCourse.end_date).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Enrollment</p>
                    <p className="font-medium">
                      {selectedCourse.enrolled_students || 0} / {selectedCourse.max_students} students
                    </p>
                    <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${selectedCourse.max_students ? ((selectedCourse.enrolled_students || 0) / selectedCourse.max_students) * 100 : 0}%` 
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-600 mb-2">Description</p>
                  <p className="text-gray-700">{selectedCourse.description}</p>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-600">Completion Rate</p>
                      <TrendingUp className="text-blue-600" size={16} />
                    </div>
                    <p className="text-2xl font-bold text-gray-900">{selectedCourse.completion_rate || 0}%</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-600">Average Grade</p>
                      <BarChart3 className="text-green-600" size={16} />
                    </div>
                    <p className="text-2xl font-bold text-gray-900">{selectedCourse.average_grade || 0}%</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-600">Revenue</p>
                      <DollarSign className="text-purple-600" size={16} />
                    </div>
                    <p className="text-xl font-bold text-gray-900">
                      {(((selectedCourse.enrolled_students || 0) * (selectedCourse.tuition_fee || 0)) / 1000000).toFixed(1)}M
                    </p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-gray-600">Resources</p>
                      <FileText className="text-orange-600" size={16} />
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {(selectedCourse.materials || 0) + (selectedCourse.assignments || 0) + (selectedCourse.exams || 0)}
                    </p>
                  </div>
                </div>

                <AIRecommendations course={selectedCourse} />
              </div>
            )}

            {activeTab === 'schedule' && (
              <div>
                <h5 className="font-medium text-gray-900 mb-4">Class Schedule</h5>
                <div className="space-y-3">
                  {selectedCourse.schedule?.map((sch, index) => (
                    <div key={`schedule-${index}`} className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                      <Calendar className="text-gray-400" size={20} />
                      <div className="flex-1">
                        <p className="font-medium">{sch.day}</p>
                        <p className="text-sm text-gray-600">
                          {sch.time || `${sch.start_time} - ${sch.end_time}`} - {sch.room}
                        </p>
                      </div>
                    </div>
                  )) || <p className="text-gray-500">No schedule available</p>}
                </div>
              </div>
            )}

            {activeTab === 'materials' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <FileText className="mx-auto text-blue-600 mb-2" size={24} />
                    <p className="text-2xl font-bold">{selectedCourse.materials || 0}</p>
                    <p className="text-sm text-gray-600">Study Materials</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="mx-auto text-green-600 mb-2" size={24} />
                    <p className="text-2xl font-bold">{selectedCourse.assignments || 0}</p>
                    <p className="text-sm text-gray-600">Assignments</p>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <Award className="mx-auto text-purple-600 mb-2" size={24} />
                    <p className="text-2xl font-bold">{selectedCourse.exams || 0}</p>
                    <p className="text-sm text-gray-600">Examinations</p>
                  </div>
                </div>
                
                <button className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  View All Course Materials
                </button>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-6">
                  <h5 className="font-medium text-gray-900 mb-4">Performance Analytics</h5>
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Grade Distribution</p>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm w-12">A</span>
                          <div className="flex-1 bg-gray-200 rounded-full h-4">
                            <div className="bg-green-500 h-4 rounded-full" style={{ width: '30%' }}></div>
                          </div>
                          <span className="text-sm">30%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm w-12">B</span>
                          <div className="flex-1 bg-gray-200 rounded-full h-4">
                            <div className="bg-blue-500 h-4 rounded-full" style={{ width: '45%' }}></div>
                          </div>
                          <span className="text-sm">45%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm w-12">C</span>
                          <div className="flex-1 bg-gray-200 rounded-full h-4">
                            <div className="bg-yellow-500 h-4 rounded-full" style={{ width: '20%' }}></div>
                          </div>
                          <span className="text-sm">20%</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm w-12">D/F</span>
                          <div className="flex-1 bg-gray-200 rounded-full h-4">
                            <div className="bg-red-500 h-4 rounded-full" style={{ width: '5%' }}></div>
                          </div>
                          <span className="text-sm">5%</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Attendance Rate</p>
                      <div className="flex items-center justify-center h-32">
                        <div className="text-center">
                          <p className="text-4xl font-bold text-green-600">{selectedCourse.attendance_rate || 92}%</p>
                          <p className="text-sm text-gray-600 mt-1">Average Attendance</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Activity className="text-blue-600 mt-1" size={20} />
                    <div>
                      <h6 className="font-medium text-gray-900">Engagement Metrics</h6>
                      <p className="text-sm text-gray-700 mt-1">
                        Students spend an average of 4.5 hours per week on course materials
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

              {/* Debug Info Section */}
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Debug Information</h4>
                <div className="text-xs text-gray-600 space-y-1">
                  <p>Professors loaded: {professors.length}</p>
                  <p>Schedules added: {courseSchedules.length}</p>
                  <p>Form validation: {Object.keys(errors).length === 0 ? 'Valid' : 'Has errors'}</p>
                  <p>Professor value: {watch('professor') || 'Not selected'}</p>
                  <p>Professor display: {watch('professor') ? getProfessorDisplayName(watch('professor')) : 'None'}</p>
                  <p>Semester value: {watch('semester') || 'Not selected'}</p>
                  <p>Academic Year value: {watch('academic_year') || 'Not selected'}</p>
                  <p>Mode: {modalMode}</p>
                  {Object.keys(errors).length > 0 && (
                    <div className="text-red-600">
                      Errors: {Object.keys(errors).join(', ')}
                    </div>
                  )}
                </div>
                
                {/* Show current professors for debugging */}
                <details className="mt-2">
                  <summary className="text-xs cursor-pointer">Show Professors List</summary>
                  <div className="mt-1 text-xs">
                    {professors.map(prof => (
                      <div key={prof.id} className="py-1">
                        ID: {prof.id}, Name: {prof.first_name} {prof.last_name}, Username: {prof.username}
                      </div>
                    ))}
                  </div>
                </details>
              </div>

              <div className="mt-6 flex gap-3">
              <button
                onClick={() => handleEditCourse(selectedCourse)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Edit Course
              </button>
              <button
                onClick={() => handleDuplicateCourse(selectedCourse)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Duplicate
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="p-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course Code
                </label>
                <input
                  type="text"
                  {...register('course_code')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.course_code ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="CS101"
                />
                {errors.course_code && (
                  <p className="mt-1 text-sm text-red-500">{errors.course_code.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Course Name
                </label>
                <input
                  type="text"
                  {...register('course_name')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.course_name ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Introduction to Programming"
                />
                {errors.course_name && (
                  <p className="mt-1 text-sm text-red-500">{errors.course_name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Department
                </label>
                <select
                  {...register('department')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.department ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
                {errors.department && (
                  <p className="mt-1 text-sm text-red-500">{errors.department.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Professor
                </label>
                <select
                  {...register('professor')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.professor ? 'border-red-500' : 'border-gray-300'
                  }`}
                  onChange={(e) => {
                    console.log('Professor selection changed:', e.target.value);
                    console.log('Selected professor type:', typeof e.target.value);
                    // Manually trigger form value change
                    setValue('professor', e.target.value);
                  }}
                >
                  <option value="">Select Professor</option>
                  {professors.map(prof => (
                    <option key={`prof-${prof.id || prof.user_id}`} value={prof.id}>
                      {prof.first_name && prof.last_name 
                        ? `${prof.first_name} ${prof.last_name}` 
                        : prof.username || prof.email
                      } 
                      {prof.employee_id && ` (${prof.employee_id})`}
                      {prof.role && ` - ${prof.role}`}
                    </option>
                  ))}
                </select>
                {errors.professor && (
                  <p className="mt-1 text-sm text-red-500">{errors.professor.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Credits
                </label>
                <input
                  type="number"
                  {...register('credits')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.credits ? 'border-red-500' : 'border-gray-300'
                  }`}
                  min="1"
                  max="6"
                />
                {errors.credits && (
                  <p className="mt-1 text-sm text-red-500">{errors.credits.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Students
                </label>
                <input
                  type="number"
                  {...register('max_students')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.max_students ? 'border-red-500' : 'border-gray-300'
                  }`}
                  min="1"
                />
                {errors.max_students && (
                  <p className="mt-1 text-sm text-red-500">{errors.max_students.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Start Date
                </label>
                <input
                  type="date"
                  {...register('start_date')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.start_date ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.start_date && (
                  <p className="mt-1 text-sm text-red-500">{errors.start_date.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  End Date
                </label>
                <input
                  type="date"
                  {...register('end_date')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.end_date ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.end_date && (
                  <p className="mt-1 text-sm text-red-500">{errors.end_date.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Semester
                </label>
                <select
                  {...register('semester')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.semester ? 'border-red-500' : 'border-gray-300'
                  }`}
                  onChange={(e) => {
                    console.log('Semester selection changed:', e.target.value);
                    setValue('semester', e.target.value);
                  }}
                >
                  <option value="">Select Semester</option>
                  <option value="FALL">Fall</option>
                  <option value="SPRING">Spring</option>
                  <option value="SUMMER">Summer</option>
                  <option value="WINTER">Winter</option>
                </select>
                {errors.semester && (
                  <p className="mt-1 text-sm text-red-500">{errors.semester.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Academic Year
                </label>
                <select
                  {...register('academic_year')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.academic_year ? 'border-red-500' : 'border-gray-300'
                  }`}
                  onChange={(e) => {
                    console.log('Academic year selection changed:', e.target.value);
                    setValue('academic_year', e.target.value);
                  }}
                >
                  <option value="">Select Academic Year</option>
                  <option value="2024">2024</option>
                  <option value="2025">2025</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
                {errors.academic_year && (
                  <p className="mt-1 text-sm text-red-500">{errors.academic_year.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tuition Fee (CFA)
                </label>
                <input
                  type="number"
                  {...register('tuition_fee')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.tuition_fee ? 'border-red-500' : 'border-gray-300'
                  }`}
                  min="0"
                />
                {errors.tuition_fee && (
                  <p className="mt-1 text-sm text-red-500">{errors.tuition_fee.message}</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                {...register('description')}
                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                  errors.description ? 'border-red-500' : 'border-gray-300'
                }`}
                rows="3"
                placeholder="Course description..."
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-500">{errors.description.message}</p>
              )}
            </div>

            {/* Schedule Section */}
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Course Schedule
                </label>
                <button
                  type="button"
                  onClick={() => setShowScheduleModal(true)}
                  className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Add Schedule
                </button>
              </div>
              
              {courseSchedules.length > 0 ? (
                <div className="space-y-2">
                  {courseSchedules.map((schedule, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <Calendar className="text-gray-400" size={16} />
                        <span className="text-sm">
                          {schedule.day} - {schedule.time || `${schedule.start_time} - ${schedule.end_time}`} ({schedule.room})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSchedule(index)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <XCircle size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 italic">No schedule added yet</p>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Processing...' : modalMode === 'add' ? 'Create Course' : 'Update Course'}
              </button>
              
              {/* Debug button - remove in production */}
              <button
                type="button"
                onClick={() => {
                  const formData = watch();
                  console.log('=== CURRENT FORM STATE ===');
                  console.log('All form data:', formData);
                  console.log('Professor:', formData.professor);
                  console.log('Semester:', formData.semester);
                  console.log('Academic Year:', formData.academic_year);
                  console.log('Course schedules:', courseSchedules);
                  console.log('Professors available:', professors);
                  console.log('=== END DEBUG ===');
                }}
                className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
              >
                Debug Form State
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  // Schedule Modal
  const ScheduleModal = () => {
    const [scheduleData, setScheduleData] = useState({
      day: '',
      start_time: '',
      end_time: '',
      room: ''
    });

    const handleScheduleSubmit = (e) => {
      e.preventDefault();
      if (scheduleData.day && scheduleData.start_time && scheduleData.end_time && scheduleData.room) {
        // Convert to backend format
        const formattedSchedule = {
          day: scheduleData.day.toUpperCase(), // Convert to uppercase for backend
          start_time: scheduleData.start_time,
          end_time: scheduleData.end_time,
          room: scheduleData.room,
          // Also include the old format for display
          time: `${scheduleData.start_time} - ${scheduleData.end_time}`
        };
        handleAddSchedule(formattedSchedule);
        setScheduleData({ day: '', start_time: '', end_time: '', room: '' });
      }
    };

    return showScheduleModal ? (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl w-full max-w-md p-6">
          <h4 className="text-lg font-semibold mb-4">Add Class Schedule</h4>
          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Day of Week
              </label>
              <select
                value={scheduleData.day}
                onChange={(e) => setScheduleData({...scheduleData, day: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select Day</option>
                <option value="MONDAY">Monday</option>
                <option value="TUESDAY">Tuesday</option>
                <option value="WEDNESDAY">Wednesday</option>
                <option value="THURSDAY">Thursday</option>
                <option value="FRIDAY">Friday</option>
                <option value="SATURDAY">Saturday</option>
                <option value="SUNDAY">Sunday</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time
              </label>
              <input
                type="time"
                value={scheduleData.start_time}
                onChange={(e) => setScheduleData({...scheduleData, start_time: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time
              </label>
              <input
                type="time"
                value={scheduleData.end_time}
                onChange={(e) => setScheduleData({...scheduleData, end_time: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Room/Location
              </label>
              <input
                type="text"
                value={scheduleData.room}
                onChange={(e) => setScheduleData({...scheduleData, room: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Lab 101"
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Schedule
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null;
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Course Management</h2>
        <p className="text-gray-600 mt-1">Manage all courses and curriculum</p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Courses</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalCourses}</p>
            </div>
            <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <BookOpen className="text-blue-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Courses</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeCourses}</p>
            </div>
            <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Enrollment</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalStudents}</p>
            </div>
            <div className="h-10 w-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Users className="text-purple-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-xl font-bold text-gray-900">
                {(stats.totalRevenue / 1000000).toFixed(1)}M
              </p>
            </div>
            <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <DollarSign className="text-orange-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Rating</p>
              <p className="text-2xl font-bold text-gray-900">{stats.averageRating.toFixed(1)}</p>
            </div>
            <div className="h-10 w-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Star className="text-yellow-600" size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search courses by name, code or professor..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
          
          <div className="flex gap-3">
            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>

            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="completed">Completed</option>
            </select>
            
            <button 
              onClick={handleSearch}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Filter size={16} />
              Search
            </button>
            
            <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
              <Download size={16} />
              Export
            </button>
            
            <button
              onClick={handleAddCourse}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={16} />
              Add Course
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}

      {/* Courses Grid */}
      {!loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCourses.length > 0 ? (
            filteredCourses.map((course) => (
              <div key={course.id} className="bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="font-semibold text-gray-900">{course.course_name}</h4>
                      <p className="text-sm text-gray-600">{course.course_code}</p>
                    </div>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      course.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {course.status}
                    </span>
                  </div>

                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Department</span>
                      <span className="font-medium">{course.department}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Professor</span>
                      <span className="font-medium">{course.professor}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Credits</span>
                      <span className="font-medium">{course.credits}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Enrollment</span>
                      <span className="font-medium">{course.enrolled_students || 0}/{course.max_students}</span>
                    </div>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-gray-600">Progress</span>
                      <span className="font-medium">{course.completion_rate || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${course.completion_rate || 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      <Star className="text-yellow-400 fill-current" size={16} />
                      <span className="text-sm font-medium">{course.rating || 'N/A'}</span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      CFA {course.tuition_fee?.toLocaleString() || '0'}
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleViewCourse(course)}
                      className="flex-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 flex items-center justify-center gap-1"
                    >
                      <Eye size={14} />
                      View
                    </button>
                    <button
                      onClick={() => handleEditCourse(course)}
                      className="flex-1 px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-1"
                    >
                      <Edit2 size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDuplicateCourse(course)}
                      className="px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                      title="Duplicate"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(course.id)}
                      className="px-3 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full flex flex-col items-center justify-center py-12">
              <BookOpen className="text-gray-400 mb-4" size={64} />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
              <p className="text-gray-600 mb-6">Get started by creating your first course</p>
              <button
                onClick={handleAddCourse}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <Plus size={16} />
                Add Course
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showModal && <CourseModal />}
      <ScheduleModal />
    </div>
  );
};

export default CourseManagement;