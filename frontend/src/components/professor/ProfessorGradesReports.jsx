import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Download, 
  Upload, 
  Search, 
  Filter,
  Plus,
  Edit,
  Save,
  X,
  Check,
  AlertCircle,
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  ChevronDown,
  Eye,
  BookOpen,
  CheckCircle,
  Clock,
  Star,
  Target,
  Award,
  Settings
} from 'lucide-react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import logo from '../../assets/hec_tchad_logo.png'; // Adjust path if needed

const ProfessorGradesReports = () => {
  const [activeTab, setActiveTab] = useState('grades');
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [selectedGradeType, setSelectedGradeType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingGrade, setEditingGrade] = useState(null);
  const [newGrade, setNewGrade] = useState('');
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const courses = [
    { id: 'all', name: 'All Courses', code: 'ALL' },
    { id: 1, name: 'Computer Maintenance', code: 'INSY8112' },
    { id: 2, name: 'Software Engineering', code: 'INSY2020' },
    { id: 3, name: 'Software Testing', code: 'INSY8111' },
    { id: 4, name: 'Software Modeling', code: 'INSY2021'},
    { id: 5, name: 'Probablity and Statistic', code: 'INSY4444'}
  ];

  const gradeTypes = [
    { id: 'all', name: 'All Types' },
    { id: 'assignment', name: 'Assignments' },
    { id: 'quiz', name: 'Quizzes' },
    { id: 'midterm', name: 'Midterm Exams' },
    { id: 'final', name: 'Final Exams' },
    { id: 'project', name: 'Projects' }
  ];

  const [grades, setGrades] = useState([
    {
      id: 1,
      student_id: '00003',
      student_name: 'Ibrahim Abdraman',
      course: 'INSY8112',
      course_name: 'Computer Maintenance',
      assignment: 'First Assignment',
      type: 'project',
      grade: 85,
      max_points: 100,
      submitted_date: '2025-07-15',
      graded_date: '2025-07-18',
      status: 'graded',
      feedback: 'Excellent work on normalization. Minor issues with indexing strategy.'
    },
    {
      id: 2,
      student_id: '00014',
      student_name: 'Yahya Mahamat',
      course: 'INSY2020',
      course_name: 'Software Engineering',
      assignment: 'Use case Diagram',
      type: 'assignment',
      grade: 92,
      max_points: 100,
      submitted_date: '2025-08-14',
      graded_date: '2025-08-17',
      status: 'graded',
      feedback: 'Outstanding implementation. Clean code and good component structure.'
    },
    {
      id: 3,
      student_id: '00005',
      student_name: 'Kevin Muguisha',
      course: 'INSY8111',
      course_name: 'Software Testing',
      assignment: 'Uniti Testing Quiz',
      type: 'quiz',
      grade: null,
      max_points: 50,
      submitted_date: '2025-08-19',
      graded_date: null,
      status: 'pending',
      feedback: ''
    },
    {
      id: 4,
      student_id: '00009',
      student_name: 'Mahamat Ali',
      course: 'INSY2021',
      course_name: 'Software Modeling',
      assignment: 'UML Optimization Quiz',
      type: 'quiz',
      grade: null,
      max_points: 25,
      submitted_date: '2025-07-28',
      graded_date: null,
      status: 'pending',
      feedback: ''
    },
    {
      id: 5,
      student_id: '00016',
      student_name: 'Abakar Moustapha',
      course: 'INSY4444',
      course_name: 'Probability and Statistic',
      assignment: 'Midterm Exam',
      type: 'midterm',
      grade: 78,
      max_points: 100,
      submitted_date: '2025-07-15',
      graded_date: '2025-07-18',
      status: 'graded',
      feedback: 'Good understanding of core concepts.'
    },
    {
      id: 6,
      student_id: '00019',
      student_name: 'Mahamat Worou Ali',
      course: 'INSY2021',
      course_name: 'Software Modeling',
      assignment: 'Second Assignment',
      type: 'assignment',
      grade: 95,
      max_points: 100,
      submitted_date: '2025-08-09',
      graded_date: '2025-08-14',
      status: 'graded',
      feedback: 'Perfect implementation with excellent optimization.'
    }
  ]);

  // Analytics data
  const gradeAnalytics = {
    totalGraded: grades.filter(g => g.status === 'graded').length,
    pendingGrades: grades.filter(g => g.status === 'pending').length,
    averageGrade: Math.round(grades.filter(g => g.grade).reduce((sum, g) => sum + (g.grade / g.max_points * 100), 0) / grades.filter(g => g.grade).length),
    totalSubmissions: grades.length
  };

  const gradeDistribution = [
    { grade: 'A (90-100)', count: 2, percentage: 50 },
    { grade: 'B (80-89)', count: 1, percentage: 25 },
    { grade: 'C (70-79)', count: 1, percentage: 25 },
    { grade: 'D (60-69)', count: 0, percentage: 0 },
    { grade: 'F (0-59)', count: 0, percentage: 0 }
  ];

  const coursePerformance = [
    { course: 'CS401', avgGrade: 82, submissions: 15, pending: 8 },
    { course: 'CS301', avgGrade: 85, submissions: 12, pending: 3 },
    { course: 'CS201', avgGrade: 88, submissions: 18, pending: 5 }
  ];

  const monthlyGradingTrend = [
    { month: 'Sep', graded: 45, pending: 12 },
    { month: 'Oct', graded: 52, pending: 8 },
    { month: 'Nov', graded: 48, pending: 15 },
    { month: 'Dec', graded: 38, pending: 6 },
    { month: 'Jan', graded: 42, pending: 16 }
  ];

  // Filter grades based on selections
  const filteredGrades = grades.filter(grade => {
    const matchesCourse = selectedCourse === 'all' || grade.course === selectedCourse;
    const matchesType = selectedGradeType === 'all' || grade.type === selectedGradeType;
    const matchesSearch = !searchQuery || 
      grade.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      grade.student_id.includes(searchQuery) ||
      grade.assignment.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCourse && matchesType && matchesSearch;
  });

  const handleGradeEdit = (gradeId, newGradeValue) => {
    setGrades(grades.map(grade => 
      grade.id === gradeId 
        ? { 
            ...grade, 
            grade: parseFloat(newGradeValue), 
            status: 'graded',
            graded_date: new Date().toISOString().split('T')[0]
          }
        : grade
    ));
    setEditingGrade(null);
    setNewGrade('');
  };

  const handleBulkGradeUpload = (file) => {
    // Simulate bulk upload processing
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setShowBulkUpload(false);
      alert('Grades uploaded successfully!');
    }, 2000);
  };

  const exportGrades = (format = 'csv') => {
    // Simulate export functionality
    alert(`Exporting grades as ${format.toUpperCase()}...`);
  };

  const exportGradesPDF = () => {
    if (!filteredGrades.length) return;
    const doc = new jsPDF();
    const img = new window.Image();
    img.src = logo;
    img.onload = () => {
      doc.addImage(img, 'PNG', 14, 8, 30, 12);
      doc.setFontSize(16);
      doc.text('Grades Report', 50, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);
  
      doc.autoTable({
        startY: 35,
        head: [['Student', 'Student ID', 'Course', 'Assignment', 'Type', 'Grade', 'Max Points', 'Status', 'Submitted', 'Feedback']],
        body: filteredGrades.map(grade => [
          grade.student_name,
          grade.student_id,
          grade.course_name,
          grade.assignment,
          grade.type,
          grade.grade !== null ? `${grade.grade}` : 'Not graded',
          grade.max_points,
          grade.status,
          grade.submitted_date,
          grade.feedback || ''
        ]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { top: 35 }
      });
  
      // Footer
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(10);
      doc.text('Generated by: Professor', 14, pageHeight - 10);
  
      doc.save('grades_report.pdf');
    };
    if (img.complete) img.onload();
  };

  const generateTranscript = (studentId) => {
    alert(`Generating transcript for student ${studentId}...`);
  };

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Stats Card Component
  const StatsCard = ({ title, value, icon: Icon, color, trend }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          {trend && (
            <div className="flex items-center mt-2 text-sm text-green-600">
              <TrendingUp size={16} />
              <span className="ml-1">{trend}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Grades & Reports Management</h1>
        <p className="text-gray-600">Automated grade entry, report generation, and academic analytics</p>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
        <nav className="flex space-x-8 px-6">
          {[
            { id: 'grades', label: 'Grade Management', icon: FileText },
            { id: 'reports', label: 'Academic Reports', icon: BarChart3 },
            { id: 'analytics', label: 'Grade Analytics', icon: TrendingUp },
            { id: 'transcripts', label: 'Transcript Generation', icon: Award }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-4 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {activeTab === 'grades' && (
        <div className="space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Submissions"
              value={gradeAnalytics.totalSubmissions}
              icon={FileText}
              color="bg-blue-500"
            />
            <StatsCard
              title="Graded"
              value={gradeAnalytics.totalGraded}
              icon={CheckCircle}
              color="bg-green-500"
            />
            <StatsCard
              title="Pending"
              value={gradeAnalytics.pendingGrades}
              icon={Clock}
              color="bg-orange-500"
            />
            <StatsCard
              title="Average Grade"
              value={`${gradeAnalytics.averageGrade}%`}
              icon={Target}
              color="bg-purple-500"
            />
          </div>

          {/* Filters and Actions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex flex-wrap items-center gap-4">
                {/* Course Filter */}
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {courses.map(course => (
                    <option key={course.id} value={course.id === 'all' ? 'all' : course.code}>
                      {course.name}
                    </option>
                  ))}
                </select>

                {/* Grade Type Filter */}
                <select
                  value={selectedGradeType}
                  onChange={(e) => setSelectedGradeType(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {gradeTypes.map(type => (
                    <option key={type.id} value={type.id}>
                      {type.name}
                    </option>
                  ))}
                </select>

                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search students, assignments..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
              
                <button
                  onClick={exportGradesPDF}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Download size={16} />
                  Export Grades as PDF
                </button>
              </div>
            </div>

            {/* Grades Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assignment</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredGrades.map((grade) => (
                    <tr key={grade.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                            {grade.student_name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">{grade.student_name}</p>
                            <p className="text-sm text-gray-500">{grade.student_id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{grade.course}</p>
                          <p className="text-sm text-gray-500">{grade.course_name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm text-gray-900">{grade.assignment}</p>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800 capitalize">
                          {grade.type}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {editingGrade === grade.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max={grade.max_points}
                              value={newGrade}
                              onChange={(e) => setNewGrade(e.target.value)}
                              className="w-16 px-2 py-1 border border-gray-300 rounded text-sm"
                              placeholder={grade.max_points}
                            />
                            <span className="text-sm text-gray-500">/{grade.max_points}</span>
                            <button
                              onClick={() => handleGradeEdit(grade.id, newGrade)}
                              className="text-green-600 hover:text-green-700"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => {setEditingGrade(null); setNewGrade('');}}
                              className="text-red-600 hover:text-red-700"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {grade.grade !== null ? (
                              <>
                                <span className="text-sm font-medium text-gray-900">
                                  {grade.grade}/{grade.max_points}
                                </span>
                                <span className={`text-sm font-medium ${
                                  (grade.grade / grade.max_points * 100) >= 80 ? 'text-green-600' :
                                  (grade.grade / grade.max_points * 100) >= 70 ? 'text-yellow-600' :
                                  'text-red-600'
                                }`}>
                                  ({Math.round(grade.grade / grade.max_points * 100)}%)
                                </span>
                              </>
                            ) : (
                              <span className="text-sm text-gray-500">Not graded</span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          grade.status === 'graded' 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-orange-100 text-orange-800'
                        }`}>
                          {grade.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                        {grade.submitted_date}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center gap-2">
                          {grade.status === 'pending' ? (
                            <button
                              onClick={() => {
                                setEditingGrade(grade.id);
                                setNewGrade(grade.grade || '');
                              }}
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <Edit size={16} />
                            </button>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingGrade(grade.id);
                                setNewGrade(grade.grade);
                              }}
                              className="text-gray-600 hover:text-gray-700"
                            >
                              <Edit size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => alert(`Viewing submission for ${grade.student_name}`)}
                            className="text-green-600 hover:text-green-700"
                          >
                            <Eye size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredGrades.length === 0 && (
              <div className="text-center py-8">
                <FileText className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No grades found</h3>
                <p className="mt-1 text-sm text-gray-500">
                  No grades match your current filters.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Grade Distribution and Course Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Grade Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={gradeDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ grade, percentage }) => `${grade}: ${percentage}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                  >
                    {gradeDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Performance</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={coursePerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="course" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avgGrade" fill="#3B82F6" name="Average Grade" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Grading Trend */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Grading Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyGradingTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="graded" stroke="#10B981" name="Graded" />
                <Line type="monotone" dataKey="pending" stroke="#F59E0B" name="Pending" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Quick Reports */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Class Performance Report</h3>
              <p className="text-gray-600 mb-4">Generate comprehensive class performance analytics</p>
              <button className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors">
                Generate Report
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Individual Student Report</h3>
              <p className="text-gray-600 mb-4">Detailed academic progress for specific students</p>
              <button className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors">
                Generate Report
              </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Grade Distribution Report</h3>
              <p className="text-gray-600 mb-4">Statistical analysis of grade patterns</p>
              <button className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition-colors">
                Generate Report
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'transcripts' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Automated Transcript Generation</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Student</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <option value="">Choose a student...</option>
                  {filteredGrades.map(grade => (
                    <option key={grade.student_id} value={grade.student_id}>
                      {grade.student_name} ({grade.student_id})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Transcript Type</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <option value="official">Official Transcript</option>
                  <option value="unofficial">Unofficial Transcript</option>
                  <option value="grade_report">Grade Report</option>
                </select>
              </div>
            </div>
            <div className="mt-6">
              <button
                onClick={() => generateTranscript('selected')}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Generate Transcript
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {showBulkUpload && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Bulk Grade Upload</h3>
              <button
                onClick={() => setShowBulkUpload(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload CSV File
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600 mb-2">
                    Drop your CSV file here or click to browse
                  </p>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => handleBulkGradeUpload(e.target.files[0])}
                    className="hidden"
                    id="bulk-upload"
                  />
                  <label
                    htmlFor="bulk-upload"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 cursor-pointer"
                  >
                    Choose File
                  </label>
                </div>
              </div>
              
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="text-sm font-medium text-blue-900 mb-2">CSV Format:</h4>
                <p className="text-xs text-blue-700">
                  student_id, assignment_name, grade, max_points, feedback
                </p>
                <p className="text-xs text-blue-600 mt-1">
                  Example: 00101, Database Project, 85, 100, "Good work"
                </p>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowBulkUpload(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => alert('Download template...')}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Download Template
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing grades...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfessorGradesReports;