import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter,
  Download,
  FileText,
  Eye,
  MessageSquare,
  Calendar,
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Clock,
  BookOpen,
  Award,
  Target,
  Phone,
  Mail,
  MapPin,
  User,
  Edit,
  Plus,
  X
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import logo from '../../assets/hec_tchad_logo.png'; // Adjust path if needed

// Import the actual professor API
import { professorAPI } from '../../api/professor.api';

const ProfessorStudents = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [activeView, setActiveView] = useState('list'); // 'list' or 'profile'
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPerformance, setFilterPerformance] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  // Fetch student records
  const fetchStudentRecords = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch students from the API using professor.api.js
      const studentsData = await professorAPI.getStudents();
      setStudents(studentsData);
      
      // Fetch courses for filtering
      try {
        const coursesData = await professorAPI.getProfessorCourses();
        const formattedCourses = [
          { id: 'all', name: 'All Courses', code: 'ALL' },
          ...coursesData.map(course => ({
            id: course.id,
            name: course.course_name,
            code: course.course_code
          }))
        ];
        setCourses(formattedCourses);
      } catch (err) {
        // If courses fail, just use the default
        setCourses([{ id: 'all', name: 'All Courses', code: 'ALL' }]);
      }
      
    } catch (err) {
      setError(err.message || 'Failed to fetch student records');
      console.error('Error fetching student records:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch specific student details
  const fetchStudentDetails = async (studentId) => {
    try {
      setLoading(true);
      const studentData = await professorAPI.getStudentProfile(studentId);
      setSelectedStudent(studentData);
      setActiveView('profile');
    } catch (err) {
      setError(err.message || 'Failed to fetch student details');
      console.error('Error fetching student details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentRecords();
  }, []);

  // Filter students based on search and filters
  const filteredStudents = students.filter(student => {
    const matchesSearch = !searchQuery || 
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.student_id.includes(searchQuery) ||
      student.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCourse = filterCourse === 'all' || 
      student.courses.some(course => course.courseCode === filterCourse);
    
    const matchesStatus = filterStatus === 'all' || 
      student.status.toLowerCase().replace(' ', '_') === filterStatus;
    
    const matchesPerformance = filterPerformance === 'all' || 
      (filterPerformance === 'excellent' && student.gpa >= 3.5) ||
      (filterPerformance === 'good' && student.gpa >= 3.0 && student.gpa < 3.5) ||
      (filterPerformance === 'needs_improvement' && student.gpa < 3.0);
    
    return matchesSearch && matchesCourse && matchesStatus && matchesPerformance;
  });

  const handleStudentSelect = (student) => {
    // Fetch full student details when selected
    fetchStudentDetails(student.student_id);
  };

  const handleBackToList = () => {
    setSelectedStudent(null);
    setActiveView('list');
    setSearchQuery('');
  };

  const generateReport = async (studentId) => {
    try {
      // API call to generate report using professor.api.js
      const response = await professorAPI.generateReport('student_performance', {
        student_id: studentId
      });
      
      if (response.status === 'success') {
        alert('Report generation initiated. You will receive it via email.');
      } else {
        alert('Failed to generate report. Please try again.');
      }
    } catch (err) {
      alert('Error generating report. Please try again.');
      console.error('Error generating report:', err);
    }
  };

  const sendMessage = async (studentId) => {
    try {
      // In a real implementation, this would open a message dialog
      // For now, we'll show a prompt to get the message
      const message = prompt('Enter your message:');
      if (message) {
        const response = await professorAPI.sendMessage({
          recipient_id: studentId,
          message: message,
          subject: 'Message from Professor'
        });
        
        if (response.status === 'success') {
          alert('Message sent successfully!');
        }
      }
    } catch (err) {
      alert('Error sending message. Please try again.');
      console.error('Error sending message:', err);
    }
  };

  const exportStudentData = async () => {
    try {
      // Use the exportGrades method from professor.api.js
      const blob = await professorAPI.exportGrades('csv', { type: 'students' });
      
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'student_records.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Error exporting data. Please try again.');
      console.error('Error exporting data:', err);
    }
  };

  const exportStudentDataPDF = () => {
    if (!filteredStudents.length) return;
    const doc = new jsPDF();
    const img = new window.Image();
    img.src = logo;
    img.onload = () => {
      doc.addImage(img, 'PNG', 14, 8, 30, 12);
      doc.setFontSize(16);
      doc.text('Student Records', 50, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

      doc.autoTable({
        startY: 35,
        head: [['Name', 'Student ID', 'Major', 'GPA', 'Credits', 'Status']],
        body: filteredStudents.map(student => [
          student.name,
          student.student_id,
          student.major,
          student.gpa?.toFixed(2) ?? '',
          `${student.completedCredits ?? 0}/${student.totalCredits ?? 0}`,
          student.status
        ]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { top: 35 }
      });

      // Footer
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(10);
      doc.text('Generated by: Professor', 14, pageHeight - 10);

      doc.save('student_records.pdf');
    };
    if (img.complete) img.onload();
  };

  // Stats Card Component
  const StatsCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  );

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Loading state
  if (loading && activeView === 'list') {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading student records...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !students.length) {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchStudentRecords}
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
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {activeView === 'list' ? 'Student Records Management' : `${selectedStudent?.name} - Academic Profile`}
            </h1>
            <p className="text-gray-600">
              {activeView === 'list' 
                ? 'Centralized student data with academic history and performance insights'
                : `Detailed academic record for ${selectedStudent?.student_id}`
              }
            </p>
          </div>
          {activeView === 'profile' && (
            <button
              onClick={handleBackToList}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              ← Back to Student List
            </button>
          )}
        </div>
      </div>

      {activeView === 'list' ? (
        <>
          {/* Overview Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatsCard
              title="Total Students"
              value={students.length}
              icon={Users}
              color="bg-blue-500"
            />
            <StatsCard
              title="Active Students"
              value={students.filter(s => s.status === 'Active').length}
              icon={CheckCircle}
              color="bg-green-500"
            />
            <StatsCard
              title="At Risk Students"
              value={students.filter(s => s.status === 'At Risk').length}
              icon={AlertCircle}
              color="bg-red-500"
            />
            <StatsCard
              title="Average GPA"
              value={students.length > 0 ? (students.reduce((sum, s) => sum + s.gpa, 0) / students.length).toFixed(2) : '0.00'}
              icon={Award}
              color="bg-purple-500"
            />
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search students..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                  />
                </div>

                <select
                  value={filterCourse}
                  onChange={(e) => setFilterCourse(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {courses.map(course => (
                    <option key={course.id} value={course.id === 'all' ? 'all' : course.code}>
                      {course.name}
                    </option>
                  ))}
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="at_risk">At Risk</option>
                  <option value="inactive">Inactive</option>
                </select>

                <select
                  value={filterPerformance}
                  onChange={(e) => setFilterPerformance(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Performance</option>
                  <option value="excellent">Excellent (3.5+)</option>
                  <option value="good">Good (3.0-3.4)</option>
                  <option value="needs_improvement">Needs Improvement (&lt;3.0)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                {/* <button 
                  onClick={exportStudentData}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download size={16} />
                  Export Records
                </button> */}
                <button 
                  onClick={exportStudentDataPDF}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Download size={16} />
                  Export as PDF
                </button>
              </div>
            </div>
          </div>

          {/* Students Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Major</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">GPA</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Credits</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Performance</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-medium">
                            {student.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                            <div className="text-sm text-gray-500">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.student_id}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.major}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`text-sm font-medium ${
                          student.gpa >= 3.5 ? 'text-green-600' :
                          student.gpa >= 3.0 ? 'text-blue-600' :
                          student.gpa >= 2.5 ? 'text-yellow-600' :
                          'text-red-600'
                        }`}>
                          {student.gpa.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {student.completedCredits}/{student.totalCredits}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.status === 'Active' ? 'bg-green-100 text-green-800' :
                          student.status === 'At Risk' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {student.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {student.performanceIndicators.trend === 'Improving' ? (
                            <TrendingUp className="text-green-500 mr-1" size={16} />
                          ) : student.performanceIndicators.trend === 'Declining' ? (
                            <TrendingDown className="text-red-500 mr-1" size={16} />
                          ) : (
                            <Target className="text-blue-500 mr-1" size={16} />
                          )}
                          <span className="text-sm text-gray-600">{student.performanceIndicators.trend}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        <button
                          onClick={() => handleStudentSelect(student)}
                          className="text-blue-600 hover:text-blue-700"
                          title="View Profile"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => sendMessage(student.student_id)}
                          className="text-green-600 hover:text-green-700"
                          title="Send Message"
                        >
                          <MessageSquare size={16} />
                        </button>
                        <button
                          onClick={() => generateReport(student.student_id)}
                          className="text-purple-600 hover:text-purple-700"
                          title="Generate Report"
                        >
                          <FileText size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredStudents.length === 0 && (
              <div className="text-center py-8">
                <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No students found</h3>
                <p className="text-gray-600">
                  {searchQuery ? 'No students match your search criteria.' : 'No student records available.'}
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Student Profile View */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading student profile...</p>
              </div>
            </div>
          ) : selectedStudent && (
            <>
              {/* Student Header */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-6">
                    <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">
                      {selectedStudent.name.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900 mb-1">{selectedStudent.name}</h2>
                      <p className="text-gray-600 mb-2">{selectedStudent.student_id} • {selectedStudent.major}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Mail size={14} />
                          {selectedStudent.email}
                        </div>
                        <div className="flex items-center gap-1">
                          <Phone size={14} />
                          {selectedStudent.phone}
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin size={14} />
                          {selectedStudent.address}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => sendMessage(selectedStudent.student_id)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <MessageSquare size={16} />
                      Message
                    </button>
                    <button
                      onClick={() => generateReport(selectedStudent.student_id)}
                      className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    >
                      <FileText size={16} />
                      Generate Report
                    </button>
                  </div>
                </div>
              </div>

              {/* Academic Overview */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatsCard
                  title="Current GPA"
                  value={selectedStudent.gpa.toFixed(2)}
                  icon={Award}
                  color="bg-blue-500"
                  subtitle={`${selectedStudent.currentSemester}`}
                />
                <StatsCard
                  title="Credits Progress"
                  value={`${selectedStudent.completedCredits}/${selectedStudent.totalCredits}`}
                  icon={BookOpen}
                  color="bg-green-500"
                  subtitle={`${Math.round((selectedStudent.completedCredits / selectedStudent.totalCredits) * 100)}% Complete`}
                />
                <StatsCard
                  title="Risk Level"
                  value={selectedStudent.performanceIndicators.riskLevel}
                  icon={selectedStudent.performanceIndicators.riskLevel === 'High' ? AlertCircle : CheckCircle}
                  color={selectedStudent.performanceIndicators.riskLevel === 'High' ? 'bg-red-500' : selectedStudent.performanceIndicators.riskLevel === 'Low' ? 'bg-green-500' : 'bg-yellow-500'}
                  subtitle={selectedStudent.performanceIndicators.trend}
                />
                <StatsCard
                  title="Active Courses"
                  value={selectedStudent.courses.length}
                  icon={Calendar}
                  color="bg-purple-500"
                  subtitle="Currently Enrolled"
                />
              </div>

              {/* Performance Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Grade Trend */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Grade Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={selectedStudent.gradeHistory}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="grade" 
                        stroke="#3B82F6" 
                        strokeWidth={2}
                        name="Grade"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                {/* Attendance Trend */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Trend</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={selectedStudent.attendanceHistory}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="attendance" 
                        stroke="#10B981" 
                        strokeWidth={2}
                        name="Attendance %"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Current Courses */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Current Enrolled Courses</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {selectedStudent.courses.map((course, index) => (
                    <div key={index} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-medium text-gray-900">{course.courseName}</h4>
                          <p className="text-sm text-gray-600">{course.courseCode}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          course.status === 'Enrolled' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {course.status}
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Current Grade:</span>
                          <span className={`text-sm font-medium ${
                            course.currentGrade >= 90 ? 'text-green-600' :
                            course.currentGrade >= 80 ? 'text-blue-600' :
                            course.currentGrade >= 70 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {course.currentGrade}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Attendance:</span>
                          <span className={`text-sm font-medium ${
                            course.attendance >= 90 ? 'text-green-600' :
                            course.attendance >= 80 ? 'text-blue-600' :
                            course.attendance >= 70 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {course.attendance}%
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Last Activity:</span>
                          <span className="text-sm text-gray-900">{course.lastActivity}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Academic History */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Academic History</h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Semester</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">GPA</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Credits</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {selectedStudent.academicHistory.map((semester, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">{semester.semester}</td>
                          <td className="px-4 py-3">
                            <span className={`text-sm font-medium ${
                              semester.gpa >= 3.5 ? 'text-green-600' :
                              semester.gpa >= 3.0 ? 'text-blue-600' :
                              semester.gpa >= 2.5 ? 'text-yellow-600' :
                              'text-red-600'
                            }`}>
                              {semester.gpa.toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">{semester.credits}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              {semester.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Performance Analysis */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                {/* Strengths & Weaknesses */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Analysis</h3>
                  
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-green-700 mb-2 flex items-center gap-2">
                      <CheckCircle size={16} />
                      Strengths
                    </h4>
                    <div className="space-y-1">
                      {selectedStudent.performanceIndicators.strengths.map((strength, index) => (
                        <span key={index} className="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full mr-2 mb-1">
                          {strength}
                        </span>
                      ))}
                    </div>
                  </div>

                  {selectedStudent.performanceIndicators.weaknesses.length > 0 && (
                    <div className="mb-6">
                      <h4 className="text-sm font-medium text-red-700 mb-2 flex items-center gap-2">
                        <AlertCircle size={16} />
                        Areas for Improvement
                      </h4>
                      <div className="space-y-1">
                        {selectedStudent.performanceIndicators.weaknesses.map((weakness, index) => (
                          <span key={index} className="inline-block bg-red-100 text-red-800 text-xs px-2 py-1 rounded-full mr-2 mb-1">
                            {weakness}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <h4 className="text-sm font-medium text-blue-700 mb-2 flex items-center gap-2">
                      <Target size={16} />
                      Recommendations
                    </h4>
                    <ul className="text-sm text-gray-600 space-y-1">
                      {selectedStudent.performanceIndicators.recommendations.map((rec, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-blue-500 mt-1">•</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Student Information */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Information</h3>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-500">Date of Birth</label>
                        <p className="text-sm text-gray-900">{new Date(selectedStudent.dateOfBirth).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Enrollment Date</label>
                        <p className="text-sm text-gray-900">{new Date(selectedStudent.enrollmentDate).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Contact Information</label>
                      <div className="mt-1 space-y-1">
                        <p className="text-sm text-gray-900 flex items-center gap-2">
                          <Mail size={14} />
                          {selectedStudent.email}
                        </p>
                        <p className="text-sm text-gray-900 flex items-center gap-2">
                          <Phone size={14} />
                          {selectedStudent.phone}
                        </p>
                        <p className="text-sm text-gray-900 flex items-center gap-2">
                          <MapPin size={14} />
                          {selectedStudent.address}
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-500">Academic Status</label>
                      <div className="mt-1 space-y-2">
                        <p className="text-sm text-gray-900">
                          <span className="font-medium">Status:</span> 
                          <span className={`ml-2 px-2 py-1 text-xs rounded-full ${
                            selectedStudent.status === 'Active' ? 'bg-green-100 text-green-800' :
                            selectedStudent.status === 'At Risk' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {selectedStudent.status}
                          </span>
                        </p>
                        <p className="text-sm text-gray-900">
                          <span className="font-medium">Current Semester:</span> {selectedStudent.currentSemester}
                        </p>
                        <p className="text-sm text-gray-900">
                          <span className="font-medium">Major:</span> {selectedStudent.major}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => sendMessage(selectedStudent.student_id)}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <MessageSquare size={16} />
                    Send Message
                  </button>
                  <button
                    onClick={() => generateReport(selectedStudent.student_id)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <FileText size={16} />
                    Generate Report
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                    <Calendar size={16} />
                    Schedule Meeting
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors">
                    <Edit size={16} />
                    Update Record
                  </button>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};

export default ProfessorStudents;