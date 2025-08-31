
import React, { useState, useEffect } from 'react';
import { 
  FiPlus, 
  FiEdit, 
  FiTrash2, 
  FiEye, 
  FiUsers, 
  FiClock, 
  FiCalendar,
  FiBookOpen,
  FiFileText,
  FiSend,
  FiFilter,
  FiSearch,
  FiDownload,
  FiBarChart,
  FiLoader
} from 'react-icons/fi';
import professorAPI from '../../api/professor.api';

const ProfessorExaminations = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [examinations, setExaminations] = useState([]);
  const [courses, setCourses] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [error, setError] = useState(null);
  const [dashboardStats, setDashboardStats] = useState({});

  // Initialize component data
  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setDataLoading(true);
    setError(null);
    try {
      await Promise.all([
        fetchCourses(),
        fetchExaminations(),
        fetchDashboardStats()
      ]);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      setError('Failed to load data. Please try again.');
      showToast('Failed to load data. Please try again.', 'error');
    } finally {
      setDataLoading(false);
    }
  };

  const fetchCourses = async () => {
    try {
      const coursesData = await professorAPI.getProfessorCourses();
      console.log('Fetched Courses:', coursesData);
      setCourses(coursesData);
    } catch (error) {
      console.error('Error fetching courses:', error);
      throw error;
    }
  };

  const fetchExaminations = async () => {
    try {
      const examinationsData = await professorAPI.getExaminations();
      setExaminations(examinationsData);
    } catch (error) {
      console.error('Error fetching examinations:', error);
      throw error;
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const stats = await professorAPI.getDashboardStats();
      setDashboardStats(stats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      // Don't throw here as stats are not critical
    }
  };

  // Toast notification helper
  const showToast = (message, type = 'success') => {
    // Simple toast implementation - you can replace with react-toastify or similar
    console.log(`${type.toUpperCase()}: ${message}`);
    // For now, just use alert - replace with proper toast library
    if (type === 'error') {
      alert(`Error: ${message}`);
    }
  };

  const [formData, setFormData] = useState({
    title: '',
    type: 'quiz',
    course: '',
    description: '',
    instructions: '',
    dueDate: '',
    duration: '',
    totalMarks: '',
    questions: [],
    allowedAttempts: 1,
    shuffleQuestions: false,
    showResults: 'after_submission'
  });

  const [currentQuestion, setCurrentQuestion] = useState({
    type: 'multiple_choice',
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    marks: 1,
    explanation: ''
  });

  const examTypes = [
    { value: 'quiz', label: 'Quiz', icon: FiBookOpen },
    { value: 'assignment', label: 'Assignment', icon: FiFileText },
    { value: 'exam', label: 'Exam', icon: FiEdit }
  ];

  const questionTypes = [
    { value: 'multiple_choice', label: 'Multiple Choice' },
    { value: 'true_false', label: 'True/False' },
    { value: 'short_answer', label: 'Short Answer' },
    { value: 'essay', label: 'Essay' },
    { value: 'fill_blank', label: 'Fill in the Blank' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleQuestionChange = (field, value) => {
    setCurrentQuestion(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...currentQuestion.options];
    newOptions[index] = value;
    setCurrentQuestion(prev => ({
      ...prev,
      options: newOptions
    }));
  };

  const addQuestion = () => {
    if (!currentQuestion.question.trim()) {
      showToast('Please enter a question', 'error');
      return;
    }

    if (currentQuestion.type === 'multiple_choice' && 
        (!currentQuestion.options.every(opt => opt.trim()) || !currentQuestion.correctAnswer)) {
      showToast('Please fill all options and select correct answer', 'error');
      return;
    }

    const newQuestion = {
      ...currentQuestion,
      id: Date.now()
    };

    setFormData(prev => ({
      ...prev,
      questions: [...prev.questions, newQuestion]
    }));

    // Reset current question
    setCurrentQuestion({
      type: 'multiple_choice',
      question: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      marks: 1,
      explanation: ''
    });

    showToast('Question added successfully');
  };

  const removeQuestion = (questionId) => {
    setFormData(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== questionId)
    }));
    showToast('Question removed');
  };

  const handleSubmit = async (action) => {
    setLoading(true);
    try {
      if (!formData.title || !formData.course || !formData.dueDate) {
        showToast('Please fill all required fields', 'error');
        return;
      }

      if (formData.type !== 'assignment' && formData.questions.length === 0) {
        showToast('Please add at least one question', 'error');
        return;
      }

      const examPayload = {
        ...formData,
        status: action === 'save' ? 'draft' : 'published',
        course_id: formData.course, // API expects course_id
      };

      let response;
      if (formData.id) {
        // Update existing examination
        response = await professorAPI.updateExamination(formData.id, examPayload);
      } else {
        // Create new examination
        response = await professorAPI.createExamination(examPayload);
      }

      // Refresh examinations list
      await fetchExaminations();
      
      setShowCreateModal(false);
      resetForm();
      
      showToast(
        formData.id 
          ? 'Examination updated successfully'
          : action === 'save' 
            ? 'Exam saved as draft' 
            : 'Exam published successfully'
      );
    } catch (error) {
      console.error('Error saving examination:', error);
      showToast(
        error.response?.data?.message || 
        'Failed to save examination. Please try again.', 
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      type: 'quiz',
      course: '',
      description: '',
      instructions: '',
      dueDate: '',
      duration: '',
      totalMarks: '',
      questions: [],
      allowedAttempts: 1,
      shuffleQuestions: false,
      showResults: 'after_submission'
    });
    setCurrentQuestion({
      type: 'multiple_choice',
      question: '',
      options: ['', '', '', ''],
      correctAnswer: '',
      marks: 1,
      explanation: ''
    });
  };

  const deleteExam = async (examId) => {
    if (window.confirm('Are you sure you want to delete this examination?')) {
      try {
        await professorAPI.deleteExamination(examId);
        await fetchExaminations(); // Refresh list
        showToast('Examination deleted successfully');
      } catch (error) {
        console.error('Error deleting examination:', error);
        showToast('Failed to delete examination', 'error');
      }
    }
  };

  const publishExam = async (examId) => {
    try {
      await professorAPI.updateExamination(examId, { status: 'published' });
      await fetchExaminations(); // Refresh list
      showToast('Examination published successfully');
    } catch (error) {
      console.error('Error publishing examination:', error);
      showToast('Failed to publish examination', 'error');
    }
  };

  const filteredExaminations = examinations.filter(exam => {
    const matchesSearch = exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         exam.course_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || exam.type === filterType;
    const matchesStatus = filterStatus === 'all' || exam.status === filterStatus;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'published': return 'bg-green-100 text-green-800';
      case 'draft': return 'bg-yellow-100 text-yellow-800';
      case 'closed': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type) => {
    const typeData = examTypes.find(t => t.value === type);
    return typeData ? typeData.icon : FiFileText;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  // Calculate stats from current data
  const calculateStats = () => {
    const totalExams = examinations.length;
    const totalStudents = courses.reduce((sum, course) => sum + (course.enrolled_students || course.students || 0), 0);
    const pendingReviews = examinations.reduce((sum, exam) => sum + (exam.pending_submissions || 0), 0);
    const activeCourses = courses.length;

    return {
      totalExams,
      totalStudents,
      pendingReviews,
      activeCourses
    };
  };

  const stats = calculateStats();

  if (dataLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <FiLoader className="animate-spin" size={24} />
            <span>Loading examinations...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="text-red-600">
              <span>{error}</span>
            </div>
            <button
              onClick={fetchInitialData}
              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Examinations & Assessments</h1>
        <p className="text-gray-600">Create and manage quizzes, assignments, and exams for your courses</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', label: 'Overview', icon: FiBarChart },
            { id: 'examinations', label: 'All Examinations', icon: FiFileText },
            { id: 'analytics', label: 'Analytics', icon: FiBarChart }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-1 py-4 border-b-2 font-medium text-sm ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="mr-2" size={18} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100">
                  <FiFileText className="text-blue-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Exams</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalExams}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100">
                  <FiUsers className="text-green-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Students</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.totalStudents}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-yellow-100">
                  <FiClock className="text-yellow-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Pending Reviews</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.pendingReviews}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-purple-100">
                  <FiBookOpen className="text-purple-600" size={24} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Courses</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats.activeCourses}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {examTypes.map(type => (
                <button
                  key={type.value}
                  onClick={() => {
                    setFormData(prev => ({ ...prev, type: type.value }));
                    setShowCreateModal(true);
                  }}
                  className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-all"
                >
                  <type.icon className="text-blue-600 mr-3" size={24} />
                  <div className="text-left">
                    <p className="font-medium text-gray-900">Create {type.label}</p>
                    <p className="text-sm text-gray-600">New {type.label.toLowerCase()} for your students</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Examinations */}
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Examinations</h3>
              <button
                onClick={() => setActiveTab('examinations')}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                View All
              </button>
            </div>
            <div className="space-y-3">
              {examinations.slice(0, 5).map(exam => (
                <div key={exam.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                  <div className="flex items-center">
                    {React.createElement(getTypeIcon(exam.type), { 
                      className: "text-gray-400 mr-3", 
                      size: 20 
                    })}
                    <div>
                      <p className="font-medium text-gray-900">{exam.title}</p>
                      <p className="text-sm text-gray-600">
                        {exam.course_name || exam.course} • Due: {formatDate(exam.due_date)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(exam.status)}`}>
                      {exam.status}
                    </span>
                    <span className="text-sm text-gray-600">
                      {exam.submissions || 0}/{exam.total_students || 0}
                    </span>
                  </div>
                </div>
              ))}
              {examinations.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <FiFileText size={48} className="mx-auto mb-4 text-gray-300" />
                  <p>No examinations created yet</p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="mt-2 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Create your first examination
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Examinations Tab */}
      {activeTab === 'examinations' && (
        <div className="space-y-6">
          {/* Action Bar */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
            <div className="flex-1 max-w-lg">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search examinations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                {examTypes.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
              </select>

              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <FiPlus className="mr-2" size={18} />
                Create New
              </button>
            </div>
          </div>

          {/* Examinations List */}
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Examination
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Submissions
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredExaminations.map(exam => (
                    <tr key={exam.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {React.createElement(getTypeIcon(exam.type), { 
                            className: "text-gray-400 mr-3", 
                            size: 20 
                          })}
                          <div>
                            <div className="text-sm font-medium text-gray-900">{exam.title}</div>
                            <div className="text-sm text-gray-500 capitalize">{exam.type}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{exam.course_code || exam.course}</div>
                        <div className="text-sm text-gray-500">{exam.course_name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-900">
                          <FiCalendar className="mr-2 text-gray-400" size={16} />
                          {formatDate(exam.due_date)}
                        </div>
                        {exam.duration && (
                          <div className="flex items-center text-sm text-gray-500">
                            <FiClock className="mr-2" size={16} />
                            {exam.duration} mins
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(exam.status)}`}>
                          {exam.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-sm text-gray-900">
                            {exam.submissions || 0}/{exam.total_students || 0}
                          </div>
                          <div className="ml-2 w-16 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ 
                                width: `${exam.total_students ? 
                                  ((exam.submissions || 0) / exam.total_students) * 100 : 0}%` 
                              }}
                            ></div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => {
                              setSelectedExam(exam);
                              setShowViewModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-900"
                            title="View Details"
                          >
                            <FiEye size={18} />
                          </button>
                          <button
                            onClick={() => {
                              setFormData({...exam, course: exam.course_id || exam.course});
                              setShowCreateModal(true);
                            }}
                            className="text-green-600 hover:text-green-900"
                            title="Edit"
                          >
                            <FiEdit size={18} />
                          </button>
                          {exam.status === 'draft' && (
                            <button
                              onClick={() => publishExam(exam.id)}
                              className="text-purple-600 hover:text-purple-900"
                              title="Publish"
                            >
                              <FiSend size={18} />
                            </button>
                          )}
                          <button
                            onClick={() => deleteExam(exam.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete"
                          >
                            <FiTrash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredExaminations.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <FiFileText size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium mb-2">No examinations found</p>
                <p className="text-sm mb-4">
                  {searchTerm || filterType !== 'all' || filterStatus !== 'all' 
                    ? 'Try adjusting your search or filters'
                    : 'Create your first examination to get started'
                  }
                </p>
                {!searchTerm && filterType === 'all' && filterStatus === 'all' && (
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Create Examination
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg shadow-sm border">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Analytics</h3>
            <p className="text-gray-600">Detailed analytics and reporting features will be implemented here.</p>
            
            {/* Placeholder for charts and analytics */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="border border-gray-200 rounded-lg p-4 h-64 flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <FiBarChart size={48} className="mx-auto mb-2" />
                  <p>Submission Rate Chart</p>
                </div>
              </div>
              <div className="border border-gray-200 rounded-lg p-4 h-64 flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <FiBarChart size={48} className="mx-auto mb-2" />
                  <p>Grade Distribution Chart</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  {formData.id ? 'Edit' : 'Create'} {examTypes.find(t => t.value === formData.type)?.label}
                </h2>
                <button
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter examination title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type *
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => handleInputChange('type', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {examTypes.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Course *
                  </label>
                  <select
                    value={formData.course}
                    onChange={(e) => handleInputChange('course', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Course</option>
                    {courses.map(course => (
                      <option key={course.id} value={course.code}>
                        {course.code} - {course.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Due Date *
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.dueDate}
                    onChange={(e) => handleInputChange('dueDate', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {formData.type !== 'assignment' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      value={formData.duration}
                      onChange={(e) => handleInputChange('duration', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter duration in minutes"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    value={formData.totalMarks}
                    onChange={(e) => handleInputChange('totalMarks', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Enter total marks"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter examination description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Instructions
                </label>
                <textarea
                  value={formData.instructions}
                  onChange={(e) => handleInputChange('instructions', e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter instructions for students"
                />
              </div>

              {/* Advanced Settings */}
              {formData.type !== 'assignment' && (
                <div className="border-t border-gray-200 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Advanced Settings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Allowed Attempts
                      </label>
                      <select
                        value={formData.allowedAttempts}
                        onChange={(e) => handleInputChange('allowedAttempts', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value={1}>1 Attempt</option>
                        <option value={2}>2 Attempts</option>
                        <option value={3}>3 Attempts</option>
                        <option value={-1}>Unlimited</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Show Results
                      </label>
                      <select
                        value={formData.showResults}
                        onChange={(e) => handleInputChange('showResults', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="after_submission">After Submission</option>
                        <option value="after_due_date">After Due Date</option>
                        <option value="manual">Manual Release</option>
                        <option value="never">Never Show</option>
                      </select>
                    </div>

                    <div className="flex items-center pt-6">
                      <input
                        type="checkbox"
                        id="shuffleQuestions"
                        checked={formData.shuffleQuestions}
                        onChange={(e) => handleInputChange('shuffleQuestions', e.target.checked)}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label htmlFor="shuffleQuestions" className="ml-2 text-sm text-gray-700">
                        Shuffle Questions
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Questions Section (for quizzes and exams) */}
              {formData.type !== 'assignment' && (
                <div className="border-t border-gray-200 pt-6">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-medium text-gray-900">
                      Questions ({formData.questions.length})
                    </h3>
                    <span className="text-sm text-gray-600">
                      Total Points: {formData.questions.reduce((sum, q) => sum + parseInt(q.marks || 0), 0)}
                    </span>
                  </div>

                  {/* Add Question Form */}
                  <div className="bg-gray-50 p-4 rounded-lg mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Question Type
                        </label>
                        <select
                          value={currentQuestion.type}
                          onChange={(e) => handleQuestionChange('type', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          {questionTypes.map(type => (
                            <option key={type.value} value={type.value}>{type.label}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Points
                        </label>
                        <input
                          type="number"
                          value={currentQuestion.marks}
                          onChange={(e) => handleQuestionChange('marks', parseInt(e.target.value) || 1)}
                          min="1"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Question *
                      </label>
                      <textarea
                        value={currentQuestion.question}
                        onChange={(e) => handleQuestionChange('question', e.target.value)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter your question here..."
                      />
                    </div>

                    {/* Multiple Choice Options */}
                    {currentQuestion.type === 'multiple_choice' && (
                      <div className="space-y-2 mb-4">
                        <label className="block text-sm font-medium text-gray-700">
                          Answer Options *
                        </label>
                        {currentQuestion.options.map((option, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <input
                              type="radio"
                              name="correctAnswer"
                              value={option}
                              checked={currentQuestion.correctAnswer === option}
                              onChange={(e) => handleQuestionChange('correctAnswer', e.target.value)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <input
                              type="text"
                              value={option}
                              onChange={(e) => handleOptionChange(index, e.target.value)}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                              placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* True/False Options */}
                    {currentQuestion.type === 'true_false' && (
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Correct Answer *
                        </label>
                        <div className="flex space-x-4">
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="trueFalseAnswer"
                              value="true"
                              checked={currentQuestion.correctAnswer === 'true'}
                              onChange={(e) => handleQuestionChange('correctAnswer', e.target.value)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2">True</span>
                          </label>
                          <label className="flex items-center">
                            <input
                              type="radio"
                              name="trueFalseAnswer"
                              value="false"
                              checked={currentQuestion.correctAnswer === 'false'}
                              onChange={(e) => handleQuestionChange('correctAnswer', e.target.value)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2">False</span>
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Short Answer / Fill in the Blank */}
                    {(currentQuestion.type === 'short_answer' || currentQuestion.type === 'fill_blank') && (
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Expected Answer (for reference)
                        </label>
                        <input
                          type="text"
                          value={currentQuestion.correctAnswer}
                          onChange={(e) => handleQuestionChange('correctAnswer', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Enter expected answer"
                        />
                      </div>
                    )}

                    {/* Explanation */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Explanation (Optional)
                      </label>
                      <textarea
                        value={currentQuestion.explanation}
                        onChange={(e) => handleQuestionChange('explanation', e.target.value)}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Provide explanation for the correct answer..."
                      />
                    </div>

                    <button
                      type="button"
                      onClick={addQuestion}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
                    >
                      <FiPlus className="mr-2" size={16} />
                      Add Question
                    </button>
                  </div>

                  {/* Questions List */}
                  {formData.questions.length > 0 && (
                    <div className="space-y-3">
                      {formData.questions.map((question, index) => (
                        <div key={question.id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex-1">
                              <div className="flex items-center mb-2">
                                <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded">
                                  {questionTypes.find(t => t.value === question.type)?.label}
                                </span>
                                <span className="ml-2 text-sm text-gray-600">
                                  {question.marks} point{question.marks !== 1 ? 's' : ''}
                                </span>
                              </div>
                              <p className="font-medium text-gray-900 mb-2">
                                {index + 1}. {question.question}
                              </p>
                              
                              {question.type === 'multiple_choice' && (
                                <div className="ml-4 space-y-1">
                                  {question.options.map((option, optIndex) => (
                                    <div 
                                      key={optIndex} 
                                      className={`flex items-center text-sm ${
                                        option === question.correctAnswer 
                                          ? 'text-green-600 font-medium' 
                                          : 'text-gray-600'
                                      }`}
                                    >
                                      <span className="mr-2">
                                        {String.fromCharCode(65 + optIndex)}.
                                      </span>
                                      {option}
                                      {option === question.correctAnswer && (
                                        <span className="ml-2 text-green-600">✓</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {question.type === 'true_false' && (
                                <div className="ml-4 text-sm">
                                  <span className="text-green-600 font-medium">
                                    Correct Answer: {question.correctAnswer === 'true' ? 'True' : 'False'}
                                  </span>
                                </div>
                              )}

                              {(question.type === 'short_answer' || question.type === 'fill_blank') && (
                                <div className="ml-4 text-sm text-gray-600">
                                  Expected: {question.correctAnswer}
                                </div>
                              )}

                              {question.explanation && (
                                <div className="ml-4 mt-2 text-sm text-gray-600 italic">
                                  Explanation: {question.explanation}
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() => removeQuestion(question.id)}
                              className="text-red-600 hover:text-red-800 ml-4"
                              title="Remove Question"
                            >
                              <FiTrash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Assignment Instructions (for assignments) */}
              {formData.type === 'assignment' && (
                <div className="border-t border-gray-200 pt-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Assignment Details</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Submission Format
                      </label>
                      <select
                        value={formData.submissionFormat || 'file'}
                        onChange={(e) => handleInputChange('submissionFormat', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="file">File Upload</option>
                        <option value="text">Text Entry</option>
                        <option value="both">Both File and Text</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Allowed File Types (for file uploads)
                      </label>
                      <input
                        type="text"
                        value={formData.allowedFileTypes || 'pdf,doc,docx'}
                        onChange={(e) => handleInputChange('allowedFileTypes', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="pdf,doc,docx,txt"
                      />
                      <p className="mt-1 text-xs text-gray-500">Separate file types with commas</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Maximum File Size (MB)
                      </label>
                      <input
                        type="number"
                        value={formData.maxFileSize || 10}
                        onChange={(e) => handleInputChange('maxFileSize', parseInt(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="100"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmit('save')}
                disabled={loading}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save as Draft'}
              </button>
              <button
                onClick={() => handleSubmit('publish')}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {loading ? 'Publishing...' : 'Publish Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedExam && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold text-gray-900">
                  {selectedExam.title}
                </h2>
                <button
                  onClick={() => {
                    setShowViewModal(false);
                    setSelectedExam(null);
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Course</h3>
                    <p className="text-gray-900">{selectedExam.courseName} ({selectedExam.course})</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Type</h3>
                    <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                      {selectedExam.type}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Status</h3>
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedExam.status)}`}>
                      {selectedExam.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Due Date</h3>
                    <p className="text-gray-900">{selectedExam.dueDate}</p>
                  </div>
                  {selectedExam.duration && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700">Duration</h3>
                      <p className="text-gray-900">{selectedExam.duration} minutes</p>
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Total Marks</h3>
                    <p className="text-gray-900">{selectedExam.totalMarks}</p>
                  </div>
                </div>
              </div>

              {selectedExam.description && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Description</h3>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedExam.description}</p>
                </div>
              )}

              {selectedExam.instructions && (
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Instructions</h3>
                  <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{selectedExam.instructions}</p>
                </div>
              )}

              {/* Submission Statistics */}
              <div className="border-t border-gray-200 pt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Submission Statistics</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <FiUsers className="text-blue-600 mr-2" size={20} />
                      <div>
                        <p className="text-sm text-blue-600 font-medium">Total Students</p>
                        <p className="text-xl font-semibold text-blue-900">{selectedExam.totalStudents}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-green-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <FiFileText className="text-green-600 mr-2" size={20} />
                      <div>
                        <p className="text-sm text-green-600 font-medium">Submissions</p>
                        <p className="text-xl font-semibold text-green-900">{selectedExam.submissions}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 p-4 rounded-lg">
                    <div className="flex items-center">
                      <FiClock className="text-yellow-600 mr-2" size={20} />
                      <div>
                        <p className="text-sm text-yellow-600 font-medium">Pending</p>
                        <p className="text-xl font-semibold text-yellow-900">
                          {selectedExam.totalStudents - selectedExam.submissions}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-gray-600">Submission Progress</span>
                    <span className="text-sm text-gray-600">
                      {Math.round((selectedExam.submissions / selectedExam.totalStudents) * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                      style={{ width: `${(selectedExam.submissions / selectedExam.totalStudents) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="border-t border-gray-200 pt-6 mt-6">
                <div className="flex justify-between items-center">
                  <div className="flex space-x-3">
                    <button
                      onClick={() => {
                        setFormData({...selectedExam});
                        setShowViewModal(false);
                        setShowCreateModal(true);
                      }}
                      className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <FiEdit className="mr-2" size={16} />
                      Edit
                    </button>

                    {selectedExam.status === 'draft' && (
                      <button
                        onClick={() => {
                          publishExam(selectedExam.id);
                          setShowViewModal(false);
                        }}
                        className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                      >
                        <FiSend className="mr-2" size={16} />
                        Publish
                      </button>
                    )}
                  </div>

                  <div className="flex space-x-3">
                    <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
                      <FiDownload className="mr-2" size={16} />
                      Export Results
                    </button>

                    <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      <FiUsers className="mr-2" size={16} />
                      View Submissions
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessorExaminations;