import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Users, 
  FileText, 
  Calendar, 
  MessageSquare, 
  BarChart3, 
  Settings,
  Bell,
  Search,
  Plus,
  Eye,
  Edit,
  Download,
  Upload,
  CheckCircle,
  Clock,
  AlertCircle
} from 'lucide-react';

const ProfessorDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState([
    { id: 1, message: "New assignment submission from John Doe", type: "info", time: "2 min ago" },
    { id: 2, message: "Grade submission deadline in 2 days", type: "warning", time: "1 hour ago" },
    { id: 3, message: "Faculty meeting tomorrow at 10 AM", type: "info", time: "3 hours ago" }
  ]);

  // Mock data
  const professorData = {
    name: "Dr. Sarah Ahmed",
    department: "Computer Science",
    email: "s.ahmed@hec-tchad.edu",
    courses: [
      { id: 1, name: "Advanced Database Systems", code: "CS401", students: 45, status: "Active" },
      { id: 2, name: "Web Development", code: "CS301", students: 38, status: "Active" },
      { id: 3, name: "Data Structures", code: "CS201", students: 52, status: "Active" }
    ],
    recentGrades: [
      { student: "John Doe", course: "CS401", assignment: "Database Project", grade: 85, status: "Graded" },
      { student: "Jane Smith", course: "CS301", assignment: "React Assignment", grade: 92, status: "Graded" },
      { student: "Mike Johnson", course: "CS201", assignment: "Algorithm Analysis", grade: null, status: "Pending" }
    ],
    upcomingClasses: [
      { course: "CS401", time: "09:00 AM", room: "Lab 101", date: "Today" },
      { course: "CS301", time: "02:00 PM", room: "Room 205", date: "Today" },
      { course: "CS201", time: "10:00 AM", room: "Room 103", date: "Tomorrow" }
    ]
  };

  const TabButton = ({ id, label, icon: Icon, active, onClick }) => (
    <button
      onClick={() => onClick(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
        active 
          ? 'bg-blue-600 text-white' 
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <Icon size={18} />
      {label}
    </button>
  );

  const StatCard = ({ title, value, icon: Icon, color = "blue" }) => (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-full bg-${color}-100`}>
          <Icon className={`text-${color}-600`} size={24} />
        </div>
      </div>
    </div>
  );

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Courses" value={professorData.courses.length} icon={BookOpen} color="blue" />
        <StatCard title="Total Students" value={professorData.courses.reduce((acc, course) => acc + course.students, 0)} icon={Users} color="green" />
        <StatCard title="Pending Grades" value={professorData.recentGrades.filter(g => !g.grade).length} icon={FileText} color="orange" />
        <StatCard title="Today's Classes" value={professorData.upcomingClasses.filter(c => c.date === "Today").length} icon={Calendar} color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Classes */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Schedule</h3>
          <div className="space-y-3">
            {professorData.upcomingClasses.filter(c => c.date === "Today").map((class_, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{class_.course}</p>
                  <p className="text-sm text-gray-600">{class_.room}</p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-blue-600">{class_.time}</p>
                  <p className="text-sm text-gray-500">{class_.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Grading Activity */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Grading</h3>
          <div className="space-y-3">
            {professorData.recentGrades.map((grade, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{grade.student}</p>
                  <p className="text-sm text-gray-600">{grade.assignment}</p>
                </div>
                <div className="flex items-center gap-2">
                  {grade.grade ? (
                    <>
                      <span className="font-medium text-green-600">{grade.grade}%</span>
                      <CheckCircle className="text-green-500" size={16} />
                    </>
                  ) : (
                    <>
                      <span className="text-orange-600">Pending</span>
                      <Clock className="text-orange-500" size={16} />
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderCourses = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">My Courses</h2>
        <button className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
          <Plus size={16} />
          Add Course
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {professorData.courses.map((course) => (
          <div key={course.id} className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{course.name}</h3>
                <p className="text-sm text-gray-600">{course.code}</p>
              </div>
              <span className={`px-2 py-1 text-xs rounded-full ${
                course.status === 'Active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
              }`}>
                {course.status}
              </span>
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Enrolled Students</p>
              <p className="text-2xl font-bold text-blue-600">{course.students}</p>
            </div>

            <div className="flex gap-2">
              <button className="flex items-center gap-1 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
                <Eye size={14} />
                View
              </button>
              <button className="flex items-center gap-1 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                <Edit size={14} />
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderGrades = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Grade Management</h2>
        <div className="flex gap-2">
          <button className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
            <Upload size={16} />
            Import Grades
          </button>
          <button className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            <Download size={16} />
            Export Report
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <div className="flex gap-4">
            <select className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
              <option>All Courses</option>
              <option>CS401 - Advanced Database Systems</option>
              <option>CS301 - Web Development</option>
              <option>CS201 - Data Structures</option>
            </select>
            <select className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
              <option>All Assignments</option>
              <option>Midterm Exam</option>
              <option>Final Project</option>
              <option>Homework</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Assignment</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grade</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {professorData.recentGrades.map((grade, index) => (
                <tr key={index} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                        {grade.student.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">{grade.student}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{grade.course}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{grade.assignment}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {grade.grade ? (
                      <span className="text-sm font-medium text-green-600">{grade.grade}%</span>
                    ) : (
                      <span className="text-sm text-gray-500">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      grade.status === 'Graded' 
                        ? 'bg-green-100 text-green-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}>
                      {grade.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button className="text-blue-600 hover:text-blue-900 mr-3">Edit</button>
                    <button className="text-green-600 hover:text-green-900">Grade</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <BookOpen className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">IAMS - HEC TCHAD</h1>
                <p className="text-sm text-gray-600">Professor Portal</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div className="relative">
                <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                  <Bell size={20} />
                </button>
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {notifications.length}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                  SA
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{professorData.name}</p>
                  <p className="text-xs text-gray-600">{professorData.department}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-white shadow-sm border-r border-gray-200 min-h-screen">
          <nav className="p-4 space-y-2">
            <TabButton id="overview" label="Overview" icon={BarChart3} active={activeTab === 'overview'} onClick={setActiveTab} />
            <TabButton id="courses" label="My Courses" icon={BookOpen} active={activeTab === 'courses'} onClick={setActiveTab} />
            <TabButton id="grades" label="Grades" icon={FileText} active={activeTab === 'grades'} onClick={setActiveTab} />
            <TabButton id="schedule" label="Schedule" icon={Calendar} active={activeTab === 'schedule'} onClick={setActiveTab} />
            <TabButton id="messages" label="Messages" icon={MessageSquare} active={activeTab === 'messages'} onClick={setActiveTab} />
            <TabButton id="settings" label="Settings" icon={Settings} active={activeTab === 'settings'} onClick={setActiveTab} />
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'courses' && renderCourses()}
          {activeTab === 'grades' && renderGrades()}
          {activeTab === 'schedule' && (
            <div className="text-center py-12">
              <Calendar className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Schedule Management</h3>
              <p className="text-gray-600">Class scheduling interface coming soon...</p>
            </div>
          )}
          {activeTab === 'messages' && (
            <div className="text-center py-12">
              <MessageSquare className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Messages</h3>
              <p className="text-gray-600">Communication interface coming soon...</p>
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="text-center py-12">
              <Settings className="mx-auto text-gray-400 mb-4" size={48} />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Settings</h3>
              <p className="text-gray-600">Profile and preferences settings coming soon...</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default ProfessorDashboard;