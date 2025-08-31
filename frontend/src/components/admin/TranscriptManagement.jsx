import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, FileText, Search, Filter, Calendar, User, GraduationCap, Download, AlertCircle, Eye, Calculator } from 'lucide-react';

const TranscriptManagement = () => {
  const [notifications, setNotifications] = useState([]);
  const [transcripts, setTranscripts] = useState([]);
  const [students, setStudents] = useState([]);
  const [filteredTranscripts, setFilteredTranscripts] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [formData, setFormData] = useState({
    courseCode: '',
    courseName: '',
    credit: '',
    grade: '',
    semester: '',
    year: ''
  });
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showTranscriptPreview, setShowTranscriptPreview] = useState(false);
  const [previewStudentId, setPreviewStudentId] = useState('');
  const [userRole] = useState('admin'); 
  const [currentUserId] = useState('00014'); 

  // Grade to point mapping
  const gradeToPoints = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'F': 0.0
  };

  // Initialize data
  useEffect(() => {
    const mockStudents = [
      { 
        userId: '00014', 
        fullName: 'Yahya Mahamat', 
        faculty: 'Information Technology', 
        major: 'Computer Science',
        enrollmentYear: '2022',
        status: 'Active'
      },
      { 
        userId: '00011', 
        fullName: 'Abakar Ali', 
        faculty: 'Information Technology', 
        major: 'Information Systems',
        enrollmentYear: '2022',
        status: 'Active'
      },
      { 
        userId: '00003', 
        fullName: 'Ibrahim Abdraman', 
        faculty: 'Information Technology', 
        major: 'Computer Science',
        enrollmentYear: '2023',
        status: 'Active'
      }
    ];

    const mockTranscripts = [
      { 
        id: 1, 
        userId: '00014', 
        courseCode: 'INSY2032', 
        courseName: 'Introduction to Programming', 
        credit: 3, 
        grade: 'B+',
        semester: 'Fall',
        year: '2023',
        dateAdded: '2024-01-15',
        lastUpdated: '2024-01-15'
      },
      { 
        id: 2, 
        userId: '00014', 
        courseCode: 'INSY1222', 
        courseName: 'Data Structures and Algorithms', 
        credit: 4, 
        grade: 'B',
        semester: 'Spring',
        year: '2024',
        dateAdded: '2024-05-20',
        lastUpdated: '2024-05-20'
      },
      { 
        id: 3, 
        userId: '00014', 
        courseCode: 'MATH201', 
        courseName: 'Mutltivariable and Calculus', 
        credit: 4, 
        grade: 'A-',
        semester: 'Fall',
        year: '2023',
        dateAdded: '2024-01-15',
        lastUpdated: '2024-01-15'
      },
      { 
        id: 4, 
        userId: '00011', 
        courseCode: 'INSY2032', 
        courseName: 'Introduction to Programming', 
        credit: 3, 
        grade: 'C+',
        semester: 'Fall',
        year: '2023',
        dateAdded: '2024-01-15',
        lastUpdated: '2024-01-15'
      },
      { 
        id: 5, 
        userId: '00011', 
        courseCode: 'MATH201', 
        courseName: 'Mutltivariable and Calculus', 
        credit: 4, 
        grade: 'B+',
        semester: 'Spring',
        year: '2024',
        dateAdded: '2024-05-20',
        lastUpdated: '2024-05-20'
      }
    ];

    setStudents(mockStudents);
    setTranscripts(mockTranscripts);
    setFilteredTranscripts(mockTranscripts);
  }, []);

  // Filter transcripts based on selected student or user role
  useEffect(() => {
    let filtered = transcripts;

    if (userRole === 'student') {
      // Students can only see their own transcripts
      filtered = transcripts.filter(t => t.userId === currentUserId);
    } else if (selectedStudentId) {
      // Admin can filter by selected student
      filtered = transcripts.filter(t => t.userId === selectedStudentId);
    }

    setFilteredTranscripts(filtered);
  }, [selectedStudentId, transcripts, userRole, currentUserId]);

  // Get student info by ID
  const getStudentInfo = (userId) => {
    return students.find(s => s.userId === userId);
  };

  // Calculate GPA for a specific student
  const calculateGPA = (userId) => {
    const studentTranscripts = transcripts.filter(t => t.userId === userId);
    
    if (studentTranscripts.length === 0) return { gpa: '0.00', totalCredits: 0, totalCourses: 0 };

    let totalPoints = 0;
    let totalCredits = 0;

    studentTranscripts.forEach(transcript => {
      const points = gradeToPoints[transcript.grade] || 0;
      totalPoints += points * transcript.credit;
      totalCredits += transcript.credit;
    });

    return {
      gpa: totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00',
      totalCredits,
      totalCourses: studentTranscripts.length
    };
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!selectedStudentId && userRole === 'admin') {
      setNotifications(prev => [...prev, { 
        id: Date.now(), 
        type: 'error', 
        message: 'Please select a student first!' 
      }]);
      return;
    }

    const targetUserId = userRole === 'admin' ? selectedStudentId : currentUserId;
    const currentDate = new Date().toISOString().split('T')[0];
    
    if (editingId) {
      // Update existing transcript
      setTranscripts(transcripts.map(t => 
        t.id === editingId 
          ? { ...t, ...formData, credit: parseInt(formData.credit), lastUpdated: currentDate }
          : t
      ));
      setEditingId(null);
    } else {
      // Create new transcript
      const newTranscript = { 
        id: Date.now(), 
        userId: targetUserId,
        ...formData, 
        credit: parseInt(formData.credit),
        dateAdded: currentDate,
        lastUpdated: currentDate
      };
      setTranscripts([...transcripts, newTranscript]);
    }
    
    // Reset form
    setFormData({ courseCode: '', courseName: '', credit: '', grade: '', semester: '', year: '' });
    setShowForm(false);
    setNotifications(prev => [...prev, { 
      id: Date.now(), 
      type: 'success', 
      message: `Grade ${editingId ? 'updated' : 'added'} successfully! GPA recalculated.` 
    }]);
  };

  // Handle edit
  const handleEdit = (id) => {
    const transcript = transcripts.find(t => t.id === id);
    setFormData({
      courseCode: transcript.courseCode,
      courseName: transcript.courseName,
      credit: transcript.credit.toString(),
      grade: transcript.grade,
      semester: transcript.semester,
      year: transcript.year
    });
    setEditingId(id);
    setShowForm(true);
  };

  // Handle delete
  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this grade record?')) {
      setTranscripts(transcripts.filter(t => t.id !== id));
      setNotifications(prev => [...prev, { 
        id: Date.now(), 
        type: 'success', 
        message: 'Grade record deleted successfully! GPA recalculated.' 
      }]);
    }
  };

  // Generate transcript HTML for download
  const generateTranscriptHTML = (userId) => {
    const student = getStudentInfo(userId);
    const studentTranscripts = transcripts.filter(t => t.userId === userId).sort((a, b) => {
      if (a.year !== b.year) return parseInt(a.year) - parseInt(b.year);
      const semesterOrder = { 'Fall': 1, 'Spring': 2, 'Summer': 3 };
      return semesterOrder[a.semester] - semesterOrder[b.semester];
    });
    const gpaData = calculateGPA(userId);
    const currentDate = new Date().toLocaleDateString();

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Official Academic Transcript</title>
        <style>
          body { 
            font-family: 'Times New Roman', Times, serif; 
            margin: 40px; 
            color: #000;
            line-height: 1.6;
            background: white;
          }
          .header { 
            text-align: center; 
            margin-bottom: 40px; 
            border-bottom: 3px double #000;
            padding-bottom: 20px;
          }
          .header h1 { 
            font-size: 24px;
            font-weight: bold;
            margin: 0 0 10px 0;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          .header h2 { 
            font-size: 18px;
            margin: 5px 0;
            font-weight: normal;
          }
          .student-info {
            margin: 30px 0;
            background: #f9f9f9;
            padding: 20px;
            border: 1px solid #ddd;
          }
          .student-info h3 {
            margin: 0 0 15px 0;
            font-size: 16px;
            text-transform: uppercase;
            border-bottom: 1px solid #000;
            padding-bottom: 5px;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
          }
          .info-item {
            display: flex;
          }
          .info-label {
            font-weight: bold;
            width: 120px;
            flex-shrink: 0;
          }
          table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 30px 0;
            font-size: 12px;
          }
          th, td { 
            border: 1px solid #000; 
            padding: 8px 6px; 
            text-align: left;
          }
          th { 
            background: #f0f0f0; 
            font-weight: bold;
            text-align: center;
            font-size: 11px;
            text-transform: uppercase;
          }
          td {
            vertical-align: top;
          }
          .center { text-align: center; }
          .right { text-align: right; }
          .semester-header {
            background: #e0e0e0 !important;
            font-weight: bold;
            text-align: center;
            font-size: 12px;
          }
          .gpa-summary {
            margin: 30px 0;
            padding: 20px;
            border: 2px solid #000;
            background: #f9f9f9;
          }
          .gpa-summary h3 {
            margin: 0 0 15px 0;
            text-align: center;
            font-size: 16px;
            text-transform: uppercase;
          }
          .gpa-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            text-align: center;
          }
          .gpa-item {
            border: 1px solid #ccc;
            padding: 15px;
            background: white;
          }
          .gpa-value {
            font-size: 20px;
            font-weight: bold;
            color: #2563eb;
            margin: 5px 0;
          }
          .gpa-label {
            font-size: 12px;
            color: #666;
            text-transform: uppercase;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            font-size: 10px;
            color: #666;
            border-top: 1px solid #ccc;
            padding-top: 20px;
          }
          .official-seal {
            margin: 20px 0;
            text-align: center;
            font-size: 12px;
            font-style: italic;
          }
          @media print {
            body { margin: 20px; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>University Academic Transcript</h1>
          <h2>UNDERGRADUATE - GRADE TRANSCRIPT</h2>
          <p>Official Academic Record</p>
        </div>

        <div class="student-info">
          <h3>Student Information</h3>
          <div class="info-grid">
            <div class="info-item">
              <span class="info-label">User ID:</span>
              <span>${student.userId}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Full Name:</span>
              <span>${student.fullName}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Faculty:</span>
              <span>${student.faculty}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Major:</span>
              <span>${student.major}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Enrollment Year:</span>
              <span>${student.enrollmentYear}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Status:</span>
              <span>${student.status}</span>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Title</th>
              <th>Credits</th>
              <th>Grade</th>
              <th>Quality Points</th>
              <th>Semester</th>
              <th>Year</th>
            </tr>
          </thead>
          <tbody>
            ${studentTranscripts.map(t => `
              <tr>
                <td class="center">${t.courseCode}</td>
                <td>${t.courseName}</td>
                <td class="center">${t.credit}</td>
                <td class="center" style="font-weight: bold;">${t.grade}</td>
                <td class="center">${(gradeToPoints[t.grade] * t.credit).toFixed(1)}</td>
                <td class="center">${t.semester}</td>
                <td class="center">${t.year}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="gpa-summary">
          <h3>Academic Summary</h3>
          <div class="gpa-grid">
            <div class="gpa-item">
              <div class="gpa-value">${gpaData.gpa}</div>
              <div class="gpa-label">Cumulative GPA</div>
            </div>
            <div class="gpa-item">
              <div class="gpa-value">${gpaData.totalCredits}</div>
              <div class="gpa-label">Total Credits</div>
            </div>
            <div class="gpa-item">
              <div class="gpa-value">${gpaData.totalCourses}</div>
              <div class="gpa-label">Courses Completed</div>
            </div>
          </div>
        </div>

        <div class="official-seal">
          <p><strong>This is an official academic transcript.</strong></p>
          <p>Date of Issue: ${currentDate}</p>
          <p>Last Updated: ${studentTranscripts.length > 0 ? Math.max(...studentTranscripts.map(t => new Date(t.lastUpdated))) : 'N/A'}</p>
        </div>

        <div class="footer">
          <p>University Academic Records Office | Information Technology Faculty</p>
          <p>This document contains confidential student information.</p>
        </div>
      </body>
      </html>
    `;
  };

  // Handle transcript download
  const handleDownloadTranscript = (userId) => {
    const student = getStudentInfo(userId);
    const htmlContent = generateTranscriptHTML(userId);
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcript_${student.fullName.replace(/\s+/g, '_')}_${student.userId}_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setNotifications(prev => [...prev, { 
      id: Date.now(), 
      type: 'success', 
      message: `Transcript downloaded for ${student.fullName}!` 
    }]);
  };

  // Show transcript preview
  const handlePreviewTranscript = (userId) => {
    setPreviewStudentId(userId);
    setShowTranscriptPreview(true);
  };

  const currentStudent = userRole === 'student' ? getStudentInfo(currentUserId) : null;
  const selectedStudent = selectedStudentId ? getStudentInfo(selectedStudentId) : null;
  const displayStudent = currentStudent || selectedStudent;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* Notifications */}
      {notifications.length > 0 && (
        <div className="fixed top-4 right-4 z-50 space-y-2">
          {notifications.slice(-3).map(notification => (
            <div
              key={notification.id}
              className={`p-4 rounded-lg shadow-lg max-w-sm ${
                notification.type === 'success' 
                  ? 'bg-green-500 text-white' 
                  : 'bg-red-500 text-white'
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertCircle size={16} />
                <span className="text-sm font-medium">{notification.message}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            {userRole === 'admin' ? 'Academic Transcript Management' : 'My Academic Transcript'}
          </h2>
          <p className="text-gray-600">
            {userRole === 'admin' 
              ? 'Manage student grades and academic records' 
              : 'View and download your official academic transcript'}
          </p>
        </div>

        {/* Student Selection (Admin only) */}
        {userRole === 'admin' && (
          <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">Select Student</label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">Choose a student...</option>
                  {students.map(student => (
                    <option key={student.userId} value={student.userId}>
                      {student.userId} - {student.fullName} ({student.major})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Student Info Card */}
        {displayStudent && (
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 p-6 rounded-lg border border-indigo-200 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-indigo-900 mb-2">Student Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-indigo-700">User ID</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.userId}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700">Full Name</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.fullName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700">Faculty</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.faculty}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700">Major</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.major}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700">Enrollment Year</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.enrollmentYear}</p>
                  </div>
                  <div>
                    <p className="text-sm text-indigo-700">Status</p>
                    <p className="font-semibold text-indigo-900">{displayStudent.status}</p>
                  </div>
                </div>
              </div>
              <div className="text-right space-y-2">
                <button
                  onClick={() => handlePreviewTranscript(displayStudent.userId)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Eye size={16} />
                  Preview
                </button>
                <button
                  onClick={() => handleDownloadTranscript(displayStudent.userId)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download size={16} />
                  Download
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GPA Summary */}
        {displayStudent && (
          <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                Academic Performance Summary
              </h3>
              <div className="text-sm text-gray-500">
                Last Updated: {transcripts.filter(t => t.userId === displayStudent.userId).length > 0 
                  ? new Date(Math.max(...transcripts.filter(t => t.userId === displayStudent.userId).map(t => new Date(t.lastUpdated)))).toLocaleDateString()
                  : 'No records'}
              </div>
            </div>
            
            {(() => {
              const gpaData = calculateGPA(displayStudent.userId);
              return (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                    <div className="text-3xl font-bold text-indigo-600 mb-1">{gpaData.gpa}</div>
                    <div className="text-sm text-indigo-700">Cumulative GPA</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                    <div className="text-3xl font-bold text-green-600 mb-1">{gpaData.totalCredits}</div>
                    <div className="text-sm text-green-700">Total Credits</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="text-3xl font-bold text-purple-600 mb-1">{gpaData.totalCourses}</div>
                    <div className="text-sm text-purple-700">Courses Completed</div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Admin Controls */}
        {userRole === 'admin' && displayStudent && (
          <div className="bg-white p-4 rounded-lg shadow-sm border mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Grade Management</h3>
              <button
                onClick={() => setShowForm(!showForm)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                <Plus size={16} />
                Add Grade
              </button>
            </div>
          </div>
        )}

        {/* Add/Edit Grade Form */}
        {showForm && userRole === 'admin' && displayStudent && (
          <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
            <h3 className="text-lg font-semibold mb-4">
              {editingId ? 'Edit Grade' : 'Add New Grade'} - {displayStudent.fullName}
            </h3>
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <input
                  type="text"
                  name="courseCode"
                  value={formData.courseCode}
                  onChange={(e) => setFormData({...formData, courseCode: e.target.value})}
                  placeholder="Course Code (e.g., CS101)"
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
                <input
                  type="text"
                  name="courseName"
                  value={formData.courseName}
                  onChange={(e) => setFormData({...formData, courseName: e.target.value})}
                  placeholder="Course Name"
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
                <input
                  type="number"
                  name="credit"
                  value={formData.credit}
                  onChange={(e) => setFormData({...formData, credit: e.target.value})}
                  placeholder="Credits"
                  min="1"
                  max="6"
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
                <select
                  name="grade"
                  value={formData.grade}
                  onChange={(e) => setFormData({...formData, grade: e.target.value})}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Grade</option>
                  <option value="A+">A+ (4.0)</option>
                  <option value="A">A (4.0)</option>
                  <option value="A-">A- (3.7)</option>
                  <option value="B+">B+ (3.3)</option>
                  <option value="B">B (3.0)</option>
                  <option value="B-">B- (2.7)</option>
                  <option value="C+">C+ (2.3)</option>
                  <option value="C">C (2.0)</option>
                  <option value="C-">C- (1.7)</option>
                  <option value="D+">D+ (1.3)</option>
                  <option value="D">D (1.0)</option>
                  <option value="F">F (0.0)</option>
                </select>
                <select
                  name="semester"
                  value={formData.semester}
                  onChange={(e) => setFormData({...formData, semester: e.target.value})}
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Semester</option>
                  <option value="Fall">Fall</option>
                  <option value="Spring">Spring</option>
                  <option value="Summer">Summer</option>
                </select>
                <input
                  type="text"
                  name="year"
                  value={formData.year}
                  onChange={(e) => setFormData({...formData, year: e.target.value})}
                  placeholder="Year (e.g., 2024)"
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  required
                />
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  {editingId ? 'Update' : 'Add'} Grade
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    setFormData({ courseCode: '', courseName: '', credit: '', grade: '', semester: '', year: '' });
                  }}
                  className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Grades Table */}
        {displayStudent && (
          <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
            <div className="p-4 border-b">
              <h3 className="text-lg font-semibold">Academic Records - {displayStudent.fullName}</h3>
              <p className="text-sm text-gray-500 mt-1">
                Showing {filteredTranscripts.length} course records
              </p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Course Code
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Course Name
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Credits
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Quality Points
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Semester
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Last Updated
                    </th>
                    {userRole === 'admin' && (
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTranscripts.map((transcript) => {
                    const qualityPoints = (gradeToPoints[transcript.grade] * transcript.credit).toFixed(1);
                    const gradeColor = transcript.grade.startsWith('A') ? 'text-green-600 bg-green-50' :
                                     transcript.grade.startsWith('B') ? 'text-blue-600 bg-blue-50' :
                                     transcript.grade.startsWith('C') ? 'text-yellow-600 bg-yellow-50' :
                                     transcript.grade.startsWith('D') ? 'text-orange-600 bg-orange-50' :
                                     'text-red-600 bg-red-50';
                    
                    return (
                      <tr key={transcript.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-mono font-medium text-gray-900">
                          {transcript.courseCode}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {transcript.courseName}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-center">
                          {transcript.credit}
                        </td>
                        <td className="px-4 py-3 text-sm text-center">
                          <span className={`inline-flex px-3 py-1 text-sm font-bold rounded-full ${gradeColor}`}>
                            {transcript.grade}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900 text-center font-medium">
                          {qualityPoints}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {transcript.semester} {transcript.year}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {new Date(transcript.lastUpdated).toLocaleDateString()}
                        </td>
                        {userRole === 'admin' && (
                          <td className="px-4 py-3 text-sm">
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleEdit(transcript.id)} 
                                className="text-indigo-600 hover:text-indigo-900 transition-colors"
                                title="Edit Grade"
                              >
                                <Edit size={16} />
                              </button>
                              <button 
                                onClick={() => handleDelete(transcript.id)} 
                                className="text-red-600 hover:text-red-900 transition-colors"
                                title="Delete Grade"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredTranscripts.length === 0 && (
              <div className="text-center py-8">
                <div className="text-gray-500">
                  <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p className="text-lg font-medium">No academic records found</p>
                  <p className="text-sm">
                    {userRole === 'admin' 
                      ? displayStudent 
                        ? 'Add grades for this student to get started'
                        : 'Select a student to view their records'
                      : 'Your academic records will appear here once grades are added'}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Transcript Preview Modal */}
        {showTranscriptPreview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-4xl max-h-[90vh] w-full overflow-hidden">
              <div className="p-4 border-b flex items-center justify-between">
                <h3 className="text-lg font-semibold">Transcript Preview</h3>
                <button 
                  onClick={() => setShowTranscriptPreview(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div dangerouslySetInnerHTML={{ __html: generateTranscriptHTML(previewStudentId) }} />
              </div>
              <div className="p-4 border-t flex gap-2 justify-end">
                <button
                  onClick={() => handleDownloadTranscript(previewStudentId)}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Download size={16} />
                  Download Transcript
                </button>
                <button
                  onClick={() => setShowTranscriptPreview(false)}
                  className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Stats for Admin */}
        {userRole === 'admin' && !displayStudent && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <User className="w-5 h-5 text-blue-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-gray-500">Total Students</p>
                  <p className="text-2xl font-semibold text-gray-900">{students.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <GraduationCap className="w-5 h-5 text-green-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-gray-500">Total Records</p>
                  <p className="text-2xl font-semibold text-gray-900">{transcripts.length}</p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <FileText className="w-5 h-5 text-purple-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-gray-500">IT Faculty</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {students.filter(s => s.faculty === 'Information Technology').length}
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Calendar className="w-5 h-5 text-yellow-600" />
                </div>
                <div className="ml-3">
                  <p className="text-sm text-gray-500">Last Updated</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Instructions */}
        {userRole === 'admin' && !displayStudent && (
          <div className="mt-6 bg-blue-50 p-6 rounded-lg border border-blue-200">
            <h3 className="text-lg font-semibold text-blue-900 mb-2">Getting Started</h3>
            <ul className="text-blue-800 space-y-1">
              <li>• Select a student from the dropdown to view and manage their academic records</li>
              <li>• Add grades using the "Add Grade" button - GPA will be calculated automatically</li>
              <li>• Students can download their official transcripts with all formatting</li>
              <li>• Use the preview feature to see how transcripts will look before downloading</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default TranscriptManagement;