import React, { useState, useEffect } from 'react';
import { 
  Users, 
  BookOpen, 
  Eye, 
  Download,
  Search,
  Filter,
  Calendar,
  Clock,
  BarChart3,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  FileText,
  MessageSquare,
  Settings,
  MapPin,
  User
} from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { professorAPI } from '../../api/professor.api';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import logo from '../../assets/hec_tchad_logo.png'; // Adjust path if needed

const ProfessorCourses = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [activeView, setActiveView] = useState('courses'); // 'courses' or 'students'
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [courses, setCourses] = useState([]);
  const [courseStudents, setCourseStudents] = useState([]);
  const [courseAnalytics, setCourseAnalytics] = useState(null);

  // Fetch professor's assigned courses
  const fetchCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Call the real API
      const coursesData = await professorAPI.getProfessorCourses();
      
      // Transform the API data to match component expectations
      const transformedCourses = coursesData.map(course => ({
        id: course.id,
        name: course.course_name || course.name,
        code: course.course_code || course.code,
        description: course.description || 'No description available',
        semester: course.semester || 'Spring 2024',
        credits: course.credits || 3,
        status: course.status || 'Active',
        enrolledStudents: course.enrolled_students || course.student_count || 0,
        maxCapacity: course.max_students || 50,
        completionRate: course.completion_rate || 0,
        averageGrade: course.average_grade || 0,
        department: course.department,
        tuitionFee: course.tuition_fee,
        startDate: course.start_date,
        endDate: course.end_date,
        // Default schedule info (you can enhance this based on your Schedule model)
        schedule: {
          days: ["Monday", "Wednesday", "Friday"], // Default - replace with actual schedule
          time: "08:30 - 11:30",
          room: course.classroom || "Lab101",
          // building: "Computer Science Building"
        }
      }));
      
      setCourses(transformedCourses);
      
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch courses');
      console.error('Error fetching courses:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch students for a specific course
  const fetchCourseStudents = async (courseId) => {
    try {
      setLoading(true);
      
      const [studentsData, analyticsData] = await Promise.all([
        professorAPI.getCourseStudents(courseId),
        professorAPI.getCourseAnalytics(courseId).catch(() => null) // Analytics might not be implemented yet
      ]);
      
      // Transform students data
      const transformedStudents = studentsData.map(student => ({
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        student_id: student.student_id,
        email: student.email,
        attendance: student.attendance_rate || 90,
        currentGrade: student.current_grade || 0,
        status: student.status || 'Active',
        enrollmentDate: student.enrollment_date
      }));
      
      setCourseStudents(transformedStudents);
      setCourseAnalytics(analyticsData);
      
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch course students');
      console.error('Error fetching course students:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle course selection
  const handleCourseSelect = async (course) => {
    setSelectedCourse(course);
    setActiveView('students');
    await fetchCourseStudents(course.id);
  };

  // Handle export functionality
 const handleExportCourses = () => {
  if (!courses.length) return;
  const headers = ['Course Name', 'Course Code', 'Credits', 'Status', 'Enrolled Students', 'Max Capacity'];
  const rows = courses.map(course => [
    course.name,
    course.code,
    course.credits,
    course.status,
    course.enrolledStudents,
    course.maxCapacity
  ]);
  const csvContent = [headers, ...rows]
    .map(row => row.map(String).map(v => `"${v.replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'courses_export.csv');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

const handleExportCoursesPDF = () => {
  if (!courses.length) return;
  const doc = new jsPDF();
  const img = new window.Image();
  img.src = logo;
  img.onload = () => {
    doc.addImage(img, 'PNG', 14, 8, 30, 12);
    doc.setFontSize(16);
    doc.text('Course List', 50, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

    doc.autoTable({
      startY: 35,
      head: [['Course Name', 'Course Code', 'Credits', 'Status', 'Enrolled', 'Max Capacity']],
      body: courses.map(course => [
        course.name,
        course.code,
        course.credits,
        course.status,
        course.enrolledStudents,
        course.maxCapacity
      ]),
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246] },
      margin: { top: 35 }
    });

    // Footer
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(10);
    doc.text('Generated by: Professor', 14, pageHeight - 10);

    doc.save('courses_list.pdf');
  };
  if (img.complete) img.onload();
};

  const handleExportStudents = async () => {
    if (!selectedCourse) return;
    
    try {
      await professorAPI.exportGrades('csv', { course_id: selectedCourse.id });
    } catch (err) {
      console.error('Error exporting students:', err);
      alert('Failed to export student list. Please try again.');
    }
  };

  // Handle messaging
  const handleMessageAll = () => {
    // This would integrate with your communications system
    alert('Message all students functionality - integrate with communications API');
  };

  const handleMessageStudent = (studentId) => {
    // This would integrate with your communications system
    alert(`Message student ${studentId} - integrate with communications API`);
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  // Filter courses based on search and status
  const filteredCourses = courses.filter(course => {
    const matchesSearch = !searchQuery || 
      course.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.code.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || course.status.toLowerCase() === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  // Filter students for selected course
  const filteredStudents = courseStudents.filter(student =>
    !searchQuery || 
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.student_id.includes(searchQuery) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleBackToCourses = () => {
    setSelectedCourse(null);
    setActiveView('courses');
    setSearchQuery('');
    setCourseStudents([]);
    setCourseAnalytics(null);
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

  // Loading state
  if (loading && activeView === 'courses') {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading courses...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && activeView === 'courses') {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchCourses}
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
              {activeView === 'courses' ? 'My Assigned Courses' : `${selectedCourse?.name} - Students`}
            </h1>
            <p className="text-gray-600">
              {activeView === 'courses' 
                ? 'View and manage your assigned courses and enrolled students'
                : `Manage students enrolled in ${selectedCourse?.code}`
              }
            </p>
          </div>
          {activeView === 'students' && (
            <button
              onClick={handleBackToCourses}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              ← Back to Courses
            </button>
          )}
        </div>
      </div>

      {activeView === 'courses' ? (
        <>
          {/* Overview Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatsCard
              title="Total Assigned Courses"
              value={courses.length}
              icon={BookOpen}
              color="bg-blue-500"
            />
            <StatsCard
              title="Total Students"
              value={courses.reduce((sum, course) => sum + course.enrolledStudents, 0)}
              icon={Users}
              color="bg-green-500"
            />
            <StatsCard
              title="Average Completion Rate"
              value={courses.length > 0 ? `${Math.round(courses.reduce((sum, course) => sum + course.completionRate, 0) / courses.length)}%` : '0%'}
              icon={CheckCircle}
              color="bg-purple-500"
            />
            <StatsCard
              title="Average Grade"
              value={courses.length > 0 ? `${Math.round(courses.reduce((sum, course) => sum + course.averageGrade, 0) / courses.length)}%` : '0%'}
              icon={TrendingUp}
              color="bg-orange-500"
            />
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search courses..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                  />
                </div>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="upcoming">Upcoming</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={handleExportCourses}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download size={16} />
                  Export Course List
                </button>
                <button 
                  onClick={handleExportCoursesPDF}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Download size={16} />
                  Export Course List (PDF)
                </button>
              </div>
            </div>
          </div>

          {/* Courses Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div key={course.id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-1">{course.name}</h3>
                      <p className="text-sm text-gray-600">{course.code} • {course.credits} Credits</p>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      course.status === 'ACTIVE' || course.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {course.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">{course.description}</p>

                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Enrolled Students</span>
                      <span className="text-sm font-medium text-gray-900">
                        {course.enrolledStudents}/{course.maxCapacity}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((course.enrolledStudents / course.maxCapacity) * 100, 100)}%` }}
                      />
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Completion Rate</span>
                      <span className="text-sm font-medium text-green-600">{course.completionRate}%</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Average Grade</span>
                      <span className="text-sm font-medium text-blue-600">{course.averageGrade}%</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Calendar size={14} />
                      <span>{course.schedule.days.join(', ')} • {course.schedule.time}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                      <MapPin size={14} />
                      <span>{course.schedule.room}, {course.schedule.building}</span>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleCourseSelect(course)}
                        className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        <Users size={14} />
                        View Students ({course.enrolledStudents})
                      </button>
                      <button className="flex items-center gap-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                        <Eye size={14} />
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredCourses.length === 0 && (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No courses found</h3>
              <p className="text-gray-600">
                {searchQuery ? 'No courses match your search criteria.' : 'You have no assigned courses yet.'}
              </p>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Course Details Header */}
          {selectedCourse && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Course Information</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Course Code:</span>
                      <span className="font-medium">{selectedCourse.code}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Credits:</span>
                      <span className="font-medium">{selectedCourse.credits}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Department:</span>
                      <span className="font-medium">{selectedCourse.department || 'N/A'}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Schedule</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Days:</span>
                      <span className="font-medium">{selectedCourse.schedule.days.join(', ')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Time:</span>
                      <span className="font-medium">{selectedCourse.schedule.time}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-medium">{selectedCourse.schedule.room}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Performance</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Enrolled:</span>
                      <span className="font-medium">{selectedCourse.enrolledStudents}/{selectedCourse.maxCapacity}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Completion:</span>
                      <span className="font-medium text-green-600">{selectedCourse.completionRate}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Avg. Grade:</span>
                      <span className="font-medium text-blue-600">{selectedCourse.averageGrade}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Students Search and Actions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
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

              <div className="flex items-center gap-2">
                <button 
                  onClick={handleExportStudents}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download size={16} />
                  Export Student List
                </button>
                <button 
                  onClick={handleMessageAll}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <MessageSquare size={16} />
                  Message All
                </button>
              </div>
            </div>
          </div>

          {/* Loading state for students */}
          {loading && activeView === 'students' ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading students...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Students Table */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student ID</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Attendance</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Current Grade</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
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
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {student.student_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {student.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <span className={`text-sm font-medium ${
                                student.attendance >= 90 ? 'text-green-600' :
                                student.attendance >= 80 ? 'text-yellow-600' :
                                'text-red-600'
                              }`}>
                                {student.attendance}%
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`text-sm font-medium ${
                              student.currentGrade >= 90 ? 'text-green-600' :
                              student.currentGrade >= 80 ? 'text-blue-600' :
                              student.currentGrade >= 70 ? 'text-yellow-600' :
                              'text-red-600'
                            }`}>
                              {student.currentGrade}%
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              student.status === 'ENROLLED' || student.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {student.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <button 
                              title="View Profile"
                              className="text-blue-600 hover:text-blue-700"
                            >
                              <User size={16} />
                            </button>
                            <button 
                              onClick={() => handleMessageStudent(student.student_id)}
                              title="Send Message"
                              className="text-green-600 hover:text-green-700"
                            >
                              <MessageSquare size={16} />
                            </button>
                            <button 
                              title="Generate Report"
                              className="text-purple-600 hover:text-purple-700"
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
                      {searchQuery ? 'No students match your search criteria.' : 'No students enrolled in this course.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Course Analytics */}
              {courseAnalytics && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Analytics</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Students:</span>
                        <span className="font-medium">{courseAnalytics.total_students}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Average Grade:</span>
                        <span className="font-medium text-blue-600">{courseAnalytics.avg_grade}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Average Attendance:</span>
                        <span className="font-medium text-green-600">{courseAnalytics.avg_attendance}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Student Satisfaction:</span>
                        <span className="font-medium text-purple-600">{courseAnalytics.student_satisfaction || 'N/A'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <button className="w-full flex items-center gap-3 px-4 py-3 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors">
                        <FileText className="text-blue-600" size={20} />
                        <div>
                          <p className="font-medium text-gray-900">Create Assignment</p>
                          <p className="text-sm text-gray-600">Add new assignment for this course</p>
                        </div>
                      </button>
                      
                      <button className="w-full flex items-center gap-3 px-4 py-3 text-left bg-green-50 hover:bg-green-100 rounded-lg transition-colors">
                        <CheckCircle className="text-green-600" size={20} />
                        <div>
                          <p className="font-medium text-gray-900">Take Attendance</p>
                          <p className="text-sm text-gray-600">Mark attendance for today's class</p>
                        </div>
                      </button>
                      
                      <button className="w-full flex items-center gap-3 px-4 py-3 text-left bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors">
                        <BarChart3 className="text-purple-600" size={20} />
                        <div>
                          <p className="font-medium text-gray-900">View Analytics</p>
                          <p className="text-sm text-gray-600">Detailed course performance metrics</p>
                        </div>
                      </button>
                      
                      <button 
                        onClick={handleMessageAll}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                      >
                        <MessageSquare className="text-orange-600" size={20} />
                        <div>
                          <p className="font-medium text-gray-900">Send Announcement</p>
                          <p className="text-sm text-gray-600">Message all students in this course</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default ProfessorCourses;