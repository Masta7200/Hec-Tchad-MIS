import React, { useState, useEffect } from 'react';
import { Calendar, Users, CheckCircle, XCircle, BarChart3, Download, Search, Filter, Clock, TrendingUp } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import logo from '../../assets/hec_tchad_logo.png'; // Adjust the path as necessary

const AttendanceManagement = () => {
  const [selectedCourse, setSelectedCourse] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewMode, setViewMode] = useState('daily'); // daily, weekly, monthly
  
  const [courses] = useState([
    { id: 'INSY1211', name: 'Software Engineering', students: 25 },
    { id: 'INSY4441', name: 'Probability and Statistics', students: 30 },
    { id: 'INSY8222', name: 'Software Modeling', students: 22 },
    { id: 'INSY8124', name: 'Intro to Machine Learning', students: 28 },

  ]);

  const [students, setStudents] = useState([
    { id: '00003', name: 'Ibrahim Abdraman', present: true, totalClasses: 15, attended: 13 },
    { id: '00018', name: 'Fatima Hassan', present: false, totalClasses: 15, attended: 14 },
    { id: '00016', name: 'Ahmed Ali', present: true, totalClasses: 15, attended: 12 },
    { id: '00014', name: 'Yahya Mahamat', present: true, totalClasses: 15, attended: 15 },
    { id: '00015', name: 'Djoko Youssouf', present: false, totalClasses: 15, attended: 10 },
    { id: '00005', name: 'Kevin Muguisha', present: true, totalClasses: 15, attended: 13 },
    { id: '00007', name: 'Hassan Youssef', present: true, totalClasses: 15, attended: 11 },
    { id: '00008', name: 'Khadija Adam', present: false, totalClasses: 15, attended: 14 }
  ]);

  const [attendanceHistory] = useState([
    { date: '2025-07-23', totalStudents: 8, present: 6, absent: 2 },
    { date: '2025-07-30', totalStudents: 8, present: 7, absent: 1 },
    { date: '2025-08-06', totalStudents: 8, present: 8, absent: 0 },
    { date: '2025-08-13', totalStudents: 8, present: 5, absent: 3 },
    { date: '2025-08-21', totalStudents: 8, present: 7, absent: 1 }
  ]);

  const toggleAttendance = (studentId) => {
    setStudents(prev => prev.map(student => 
      student.id === studentId 
        ? { 
            ...student, 
            present: !student.present,
            attended: !student.present ? student.attended + 1 : Math.max(0, student.attended - 1)
          }
        : student
    ));
  };

  const markAllPresent = () => {
    setStudents(prev => prev.map(student => ({ ...student, present: true })));
  };

  const markAllAbsent = () => {
    setStudents(prev => prev.map(student => ({ ...student, present: false })));
  };

  const saveAttendance = () => {
    
    alert('Attendance saved successfully!');
  };

  const exportAttendance = () => {
    const doc = new jsPDF();
    const img = new window.Image();
    img.src = logo;
    img.onload = () => {
      doc.addImage(img, 'PNG', 14, 8, 30, 12);
      doc.setFontSize(16);
      doc.text('Attendance Report', 50, 20);
      doc.setFontSize(10);
      doc.text(`Course: ${courses.find(c => c.id === selectedCourse)?.name || ''}`, 14, 28);
      doc.text(`Date: ${selectedDate}`, 14, 33);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 38);
      doc.autoTable({
        startY: 43,
        head: [['Student Name', 'Student ID', 'Present', 'Attended', 'Total Classes', 'Attendance %', 'Status']],
        body: students.map(student => {
          const percentage = calculateAttendancePercentage(student.attended, student.totalClasses);
          const statusInfo = getAttendanceStatus(percentage);
          return [
            student.name,
            student.id,
            student.present ? 'Present' : 'Absent',
            student.attended,
            student.totalClasses,
            percentage + '%',
            statusInfo.status
          ];
        }),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { top: 43 }
      });
      doc.save(`attendance_report_${selectedCourse}_${selectedDate}.pdf`);
    };
    // Fallback for cached images
    if (img.complete) img.onload();
  };

  const calculateAttendancePercentage = (attended, total) => {
    return total > 0 ? ((attended / total) * 100).toFixed(1) : 0;
  };

  const getAttendanceStatus = (percentage) => {
    if (percentage >= 90) return { status: 'Excellent', color: 'text-green-600', bgColor: 'bg-green-100' };
    if (percentage >= 75) return { status: 'Good', color: 'text-blue-600', bgColor: 'bg-blue-100' };
    if (percentage >= 60) return { status: 'Average', color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
    return { status: 'Poor', color: 'text-red-600', bgColor: 'bg-red-100' };
  };

  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || 
      (filterStatus === 'present' && student.present) ||
      (filterStatus === 'absent' && !student.present);
    return matchesSearch && matchesFilter;
  });

  const presentCount = students.filter(s => s.present).length;
  const absentCount = students.length - presentCount;
  const attendanceRate = students.length > 0 ? ((presentCount / students.length) * 100).toFixed(1) : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Attendance Management</h1>
        <p className="text-gray-600">Track and manage student attendance for HEC TCHAD</p>
      </div>

      {/* Top Controls */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Course</label>
            <select 
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Select a course</option>
              {courses.map(course => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Search Students</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Filter</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Students</option>
              <option value="present">Present Only</option>
              <option value="absent">Absent Only</option>
            </select>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={markAllPresent}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
          >
            <CheckCircle className="h-4 w-4" />
            Mark All Present
          </button>
          <button
            onClick={markAllAbsent}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
          >
            <XCircle className="h-4 w-4" />
            Mark All Absent
          </button>
          <button
            onClick={saveAttendance}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Calendar className="h-4 w-4" />
            Save Attendance
          </button>
          <button
            onClick={exportAttendance}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{students.length}</p>
            </div>
            <Users className="h-10 w-10 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Present Today</p>
              <p className="text-2xl font-bold text-green-600">{presentCount}</p>
            </div>
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Absent Today</p>
              <p className="text-2xl font-bold text-red-600">{absentCount}</p>
            </div>
            <XCircle className="h-10 w-10 text-red-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Attendance Rate</p>
              <p className="text-2xl font-bold text-blue-600">{attendanceRate}%</p>
            </div>
            <TrendingUp className="h-10 w-10 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Student Attendance List */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Student Attendance</h2>
          <p className="text-sm text-gray-600">
            Mark attendance for {selectedDate}. Click 'Present' or 'Absent' for each student.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student Name
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Attendance Status
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Classes Attended
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Attendance %
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredStudents.map((student) => {
                const percentage = calculateAttendancePercentage(student.attended, student.totalClasses);
                const statusInfo = getAttendanceStatus(percentage);
                
                return (
                  <tr key={student.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{student.name}</div>
                      <div className="text-sm text-gray-500">ID: {student.id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <button
                        onClick={() => toggleAttendance(student.id)}
                        className={`inline-flex items-center px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                          student.present
                            ? 'bg-green-100 text-green-800 hover:bg-green-200'
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                        }`}
                      >
                        {student.present ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Present
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 mr-1" />
                            Absent
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm text-gray-900">
                        {student.attended} / {student.totalClasses}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className="text-sm font-medium text-gray-900">{percentage}%</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusInfo.bgColor} ${statusInfo.color}`}>
                        {statusInfo.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance History */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Recent Attendance History
          </h2>
        </div>

        <div className="p-6">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 text-sm font-medium text-gray-700">Date</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Total Students</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Present</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Absent</th>
                  <th className="text-center py-2 text-sm font-medium text-gray-700">Attendance Rate</th>
                </tr>
              </thead>
              <tbody>
                {attendanceHistory.map((record) => {
                  const rate = ((record.present / record.totalStudents) * 100).toFixed(1);
                  return (
                    <tr key={record.date} className="border-b border-gray-100">
                      <td className="py-3 text-sm text-gray-900">
                        {new Date(record.date).toLocaleDateString('en-US', { 
                          weekday: 'short', 
                          year: 'numeric', 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </td>
                      <td className="py-3 text-center text-sm text-gray-900">{record.totalStudents}</td>
                      <td className="py-3 text-center text-sm text-green-600 font-medium">{record.present}</td>
                      <td className="py-3 text-center text-sm text-red-600 font-medium">{record.absent}</td>
                      <td className="py-3 text-center">
                        <span className={`text-sm font-medium ${
                          rate >= 80 ? 'text-green-600' : rate >= 60 ? 'text-yellow-600' : 'text-red-600'
                        }`}>
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AttendanceManagement;