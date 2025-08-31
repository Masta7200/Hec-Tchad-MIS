import React, { useState, useEffect } from 'react';
import {
  FileText,
  Upload,
  Download,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  User,
  BookOpen,
  Star,
  Eye,
  Edit,
  Trash2,
  Plus,
  Search,
  Filter,
  BarChart3,
  Brain,
  MessageSquare,
  Paperclip,
  Send,
  RefreshCw
} from 'lucide-react';
// import { studentApi } from '../../api/students.api'; // Commented out for frontend-only development

const StudentAssignments = () => {
  const [activeTab, setActiveTab] = useState('all');
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [submissionData, setSubmissionData] = useState({
    text: '',
    file: null,
    comments: ''
  });

  // Mock data for frontend development
  const mockAssignments = [
    {
      id: 1,
      title: 'Data Structures Implementation',
      course: 'CS301 - Data Structures & Algorithms',
      courseCode: 'CS301',
      professor: 'Dr. Smith',
      description: 'Implement a binary search tree with insert, delete, and search operations. Include comprehensive testing and documentation.',
      dueDate: '2024-01-20T23:59:59',
      assignedDate: '2024-01-10T09:00:00',
      maxPoints: 100,
      status: 'pending',
      priority: 'high',
      estimatedTime: '8-10 hours',
      difficulty: 'Advanced',
      submissionType: ['file', 'text'],
      resources: [
        { name: 'Binary Tree Tutorial', url: '#', type: 'video' },
        { name: 'Assignment Rubric', url: '#', type: 'pdf' }
      ],
      aiSuggestions: [
        'Start with basic tree structure implementation',
        'Focus on edge cases for delete operations',
        'Include unit tests for all methods'
      ]
    },
    {
      id: 2,
      title: 'Calculus Problem Set 5',
      course: 'MATH201 - Calculus II',
      courseCode: 'MATH201',
      professor: 'Prof. Johnson',
      description: 'Solve integration problems using various techniques including integration by parts, substitution, and partial fractions.',
      dueDate: '2024-01-18T15:30:00',
      assignedDate: '2024-01-12T14:00:00',
      maxPoints: 75,
      status: 'submitted',
      priority: 'medium',
      estimatedTime: '4-6 hours',
      difficulty: 'Intermediate',
      submissionType: ['file'],
      submittedAt: '2024-01-17T20:15:00',
      submittedFiles: ['calculus_ps5_solution.pdf'],
      grade: 68,
      feedback: 'Good work on most problems. Review partial fraction decomposition for problem 7.',
      resources: [
        { name: 'Integration Techniques Guide', url: '#', type: 'pdf' },
        { name: 'Practice Problems', url: '#', type: 'link' }
      ]
    },
    {
      id: 3,
      title: 'Physics Lab Report - Electromagnetic Induction',
      course: 'PHYS201 - Physics II',
      courseCode: 'PHYS201',
      professor: 'Dr. Wilson',
      description: 'Write a comprehensive lab report analyzing the relationship between magnetic field strength and induced EMF in coils.',
      dueDate: '2024-01-25T17:00:00',
      assignedDate: '2024-01-15T11:00:00',
      maxPoints: 50,
      status: 'in_progress',
      priority: 'medium',
      estimatedTime: '6-8 hours',
      difficulty: 'Intermediate',
      submissionType: ['file', 'text'],
      draftSaved: true,
      lastModified: '2024-01-16T19:30:00',
      resources: [
        { name: 'Lab Report Template', url: '#', type: 'docx' },
        { name: 'Data Analysis Guide', url: '#', type: 'pdf' }
      ],
      aiSuggestions: [
        'Include error analysis in your calculations',
        'Compare your results with theoretical predictions',
        'Add graphs to visualize the relationship'
      ]
    },
    {
      id: 4,
      title: 'Essay: Impact of AI on Society',
      course: 'ENG101 - English Composition',
      courseCode: 'ENG101',
      professor: 'Prof. Davis',
      description: 'Write a 1500-word argumentative essay discussing the positive and negative impacts of artificial intelligence on modern society.',
      dueDate: '2024-01-22T23:59:59',
      assignedDate: '2024-01-08T10:00:00',
      maxPoints: 80,
      status: 'overdue',
      priority: 'high',
      estimatedTime: '10-12 hours',
      difficulty: 'Advanced',
      submissionType: ['text', 'file'],
      resources: [
        { name: 'Essay Writing Guide', url: '#', type: 'pdf' },
        { name: 'Citation Style Guide', url: '#', type: 'link' }
      ],
      aiSuggestions: [
        'Create an outline before writing',
        'Use credible academic sources',
        'Include counterarguments to strengthen your position'
      ]
    },
    {
      id: 5,
      title: 'Machine Learning Project Proposal',
      course: 'CS401 - Machine Learning',
      courseCode: 'CS401',
      professor: 'Dr. Anderson',
      description: 'Submit a detailed proposal for your final project including problem statement, dataset description, methodology, and expected outcomes.',
      dueDate: '2024-01-30T23:59:59',
      assignedDate: '2024-01-16T16:00:00',
      maxPoints: 60,
      status: 'pending',
      priority: 'medium',
      estimatedTime: '5-7 hours',
      difficulty: 'Advanced',
      submissionType: ['file'],
      resources: [
        { name: 'Project Proposal Template', url: '#', type: 'docx' },
        { name: 'Dataset Sources', url: '#', type: 'link' }
      ],
      aiSuggestions: [
        'Choose a dataset with sufficient complexity',
        'Clearly define success metrics',
        'Consider ethical implications of your project'
      ]
    }
  ];

  const courses = [
    { code: 'all', name: 'All Courses' },
    { code: 'CS301', name: 'CS301 - Data Structures' },
    { code: 'MATH201', name: 'MATH201 - Calculus II' },
    { code: 'PHYS201', name: 'PHYS201 - Physics II' },
    { code: 'ENG101', name: 'ENG101 - English Composition' },
    { code: 'CS401', name: 'CS401 - Machine Learning' }
  ];

  // Simulate API call with mock data
  const fetchAssignments = async () => {
    try {
      setLoading(true);
      setError(null);

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 800));

      setAssignments(mockAssignments);
    } catch (err) {
      setError('Failed to fetch assignments');
      console.error('Error fetching assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch = assignment.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assignment.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assignment.professor.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCourse = selectedCourse === 'all' || assignment.courseCode === selectedCourse;
    
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'pending' && assignment.status === 'pending') ||
                      (activeTab === 'submitted' && assignment.status === 'submitted') ||
                      (activeTab === 'in_progress' && assignment.status === 'in_progress') ||
                      (activeTab === 'overdue' && assignment.status === 'overdue') ||
                      (activeTab === 'graded' && assignment.grade !== undefined);

    return matchesSearch && matchesCourse && matchesTab;
  });

  const handleSubmitAssignment = async (assignmentId) => {
    try {
      // Simulate submission
      setAssignments(prev => prev.map(assignment => 
        assignment.id === assignmentId 
          ? { ...assignment, status: 'submitted', submittedAt: new Date().toISOString() }
          : assignment
      ));
      
      setShowSubmissionModal(false);
      setSubmissionData({ text: '', file: null, comments: '' });
      alert('Assignment submitted successfully! (Frontend demo - no backend integration yet)');
    } catch (err) {
      alert('Failed to submit assignment. Please try again.');
      console.error('Submission error:', err);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'submitted': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-blue-100 text-blue-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      case 'graded': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getDaysUntilDue = (dueDate) => {
    const due = new Date(dueDate);
    const now = new Date();
    const diffTime = due - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const AssignmentCard = ({ assignment }) => {
    const daysUntilDue = getDaysUntilDue(assignment.dueDate);
    const isOverdue = daysUntilDue < 0;

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-3 h-3 rounded-full ${getPriorityColor(assignment.priority)}`}></div>
              <span className="text-sm font-semibold text-gray-600">{assignment.courseCode}</span>
              <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(assignment.status)}`}>
                {assignment.status.replace('_', ' ').toUpperCase()}
              </span>
              {assignment.grade && (
                <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-800">
                  {assignment.grade}/{assignment.maxPoints} pts
                </span>
              )}
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{assignment.title}</h3>
            <p className="text-sm text-gray-600 mb-2">{assignment.course} • {assignment.professor}</p>
            <p className="text-sm text-gray-700 mb-3 line-clamp-2">{assignment.description}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <Calendar className="h-4 w-4 mr-2" />
            Due: {new Date(assignment.dueDate).toLocaleDateString()}
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Clock className="h-4 w-4 mr-2" />
            {assignment.estimatedTime}
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Star className="h-4 w-4 mr-2" />
            {assignment.maxPoints} points
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <BarChart3 className="h-4 w-4 mr-2" />
            {assignment.difficulty}
          </div>
        </div>

        {assignment.aiSuggestions && assignment.status === 'pending' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <Brain className="h-3 w-3 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-blue-900 mb-1">AI Study Tips</p>
                <ul className="text-xs text-blue-800 space-y-1">
                  {assignment.aiSuggestions.slice(0, 2).map((tip, index) => (
                    <li key={index}>• {tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {assignment.feedback && assignment.status === 'submitted' && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
            <p className="text-sm font-medium text-green-900 mb-1">Instructor Feedback</p>
            <p className="text-sm text-green-800">{assignment.feedback}</p>
          </div>
        )}

        {isOverdue && assignment.status === 'pending' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <p className="text-sm font-medium text-red-900">⚠️ Overdue by {Math.abs(daysUntilDue)} days</p>
          </div>
        )}

        <div className="flex gap-2">
          <button 
            onClick={() => setSelectedAssignment(assignment)}
            className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <Eye className="h-4 w-4" />
            View Details
          </button>
          
          {assignment.status === 'pending' && (
            <button 
              onClick={() => {
                setSelectedAssignment(assignment);
                setShowSubmissionModal(true);
              }}
              className="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Submit
            </button>
          )}
          
          {assignment.resources && assignment.resources.length > 0 && (
            <button className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2">
              <Download className="h-4 w-4" />
              Resources
            </button>
          )}
        </div>
      </div>
    );
  };

  const SubmissionModal = () => {
    if (!showSubmissionModal || !selectedAssignment) return null;

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Submit Assignment</h2>
              <button 
                onClick={() => setShowSubmissionModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
            <p className="text-gray-600 mt-1">{selectedAssignment.title}</p>
          </div>

          <div className="p-6">
            <div className="space-y-6">
              {selectedAssignment.submissionType.includes('text') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Text Submission
                  </label>
                  <textarea
                    value={submissionData.text}
                    onChange={(e) => setSubmissionData(prev => ({ ...prev, text: e.target.value }))}
                    rows={8}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter your submission text here..."
                  />
                </div>
              )}

              {selectedAssignment.submissionType.includes('file') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    File Upload
                  </label>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-2">Drag and drop your files here, or click to browse</p>
                    <input
                      type="file"
                      multiple
                      onChange={(e) => setSubmissionData(prev => ({ ...prev, file: e.target.files[0] }))}
                      className="hidden"
                      id="file-upload"
                    />
                    <label
                      htmlFor="file-upload"
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 cursor-pointer inline-block"
                    >
                      Choose Files
                    </label>
                    {submissionData.file && (
                      <p className="text-sm text-gray-600 mt-2">Selected: {submissionData.file.name}</p>
                    )}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Comments (Optional)
                </label>
                <textarea
                  value={submissionData.comments}
                  onChange={(e) => setSubmissionData(prev => ({ ...prev, comments: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Add any comments for your instructor..."
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSubmissionModal(false)}
                className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleSubmitAssignment(selectedAssignment.id)}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Send className="h-4 w-4" />
                Submit Assignment
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading assignments...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchAssignments}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search assignments, courses, or professors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {courses.map((course) => (
            <option key={course.code} value={course.code}>
              {course.name}
            </option>
          ))}
        </select>
      </div>

      {/* Status Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto">
        {[
          { id: 'all', label: 'All Assignments', count: assignments.length },
          { id: 'pending', label: 'Pending', count: assignments.filter(a => a.status === 'pending').length },
          { id: 'in_progress', label: 'In Progress', count: assignments.filter(a => a.status === 'in_progress').length },
          { id: 'submitted', label: 'Submitted', count: assignments.filter(a => a.status === 'submitted').length },
          { id: 'graded', label: 'Graded', count: assignments.filter(a => a.grade !== undefined).length },
          { id: 'overdue', label: 'Overdue', count: assignments.filter(a => a.status === 'overdue').length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {tab.label}
            <span className={`text-xs px-2 py-1 rounded-full ${
              activeTab === tab.id ? 'bg-blue-500' : 'bg-gray-200 text-gray-600'
            }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Assignments Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredAssignments.map((assignment) => (
          <AssignmentCard key={assignment.id} assignment={assignment} />
        ))}
      </div>

      {/* Empty State */}
      {filteredAssignments.length === 0 && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No assignments found</h3>
          <p className="text-gray-600 mb-4">
            {searchTerm || selectedCourse !== 'all' 
              ? 'Try adjusting your search or filter criteria.' 
              : 'No assignments have been posted yet.'}
          </p>
        </div>
      )}

      {/* Submission Modal */}
      <SubmissionModal />
    </div>
  );
};

export default StudentAssignments;