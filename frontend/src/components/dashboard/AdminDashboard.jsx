import React, { useState, useEffect } from 'react';
import { 
  Users, 
  BookOpen, 
  DollarSign, 
  TrendingUp, 
  AlertCircle,
  Bell,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Brain,
  GraduationCap,
  Clock,
  CheckCircle,
  XCircle,
  ChevronRight,
  Download,
  Filter,
  Search,
  Settings
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar } from 'recharts';

const AdminDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  
  // Sample data - in real app, this would come from API
  const stats = {
    totalStudents: 1247,
    totalProfessors: 89,
    totalCourses: 156,
    revenue: 2847500,
    studentGrowth: 12.5,
    revenueGrowth: 18.3,
    courseCompletion: 78.5,
    satisfactionRate: 92.3
  };

  // AI Predictions Data
  const enrollmentPrediction = [
    { month: 'Jan', actual: 1150, predicted: 1180 },
    { month: 'Feb', actual: 1200, predicted: 1220 },
    { month: 'Mar', actual: 1247, predicted: 1250 },
    { month: 'Apr', predicted: 1320 },
    { month: 'May', predicted: 1380 },
    { month: 'Jun', predicted: 1450 }
  ];

  // Performance Analytics
  const performanceData = [
    { department: 'Computer Science', avgGrade: 85, students: 320 },
    { department: 'Business Admin', avgGrade: 82, students: 280 },
    { department: 'Engineering', avgGrade: 88, students: 240 },
    { department: 'Economics', avgGrade: 79, students: 180 },
    { department: 'Mathematics', avgGrade: 86, students: 150 }
  ];

  // Revenue Analytics
  const revenueData = [
    { name: 'Tuition Fees', value: 1800000, percentage: 63.2 },
    { name: 'Online Courses', value: 450000, percentage: 15.8 },
    { name: 'Examinations', value: 320000, percentage: 11.2 },
    { name: 'Late Fees', value: 180000, percentage: 6.3 },
    { name: 'Other', value: 97500, percentage: 3.5 }
  ];

  // Student Activity Heatmap
  const activityData = [
    { day: 'Mon', hour: '8AM', value: 85 },
    { day: 'Mon', hour: '12PM', value: 95 },
    { day: 'Mon', hour: '4PM', value: 70 },
    { day: 'Tue', hour: '8AM', value: 88 },
    { day: 'Tue', hour: '12PM', value: 92 },
    { day: 'Wed', hour: '8AM', value: 90 },
    { day: 'Thu', hour: '8AM', value: 87 },
    { day: 'Fri', hour: '8AM', value: 82 }
  ];

  // Risk Students (AI Detection)
  const riskStudents = [
    { id: '00234', name: 'John Doe', risk: 'High', attendance: 45, avgGrade: 52, trend: 'declining' },
    { id: '00567', name: 'Sarah Smith', risk: 'Medium', attendance: 68, avgGrade: 65, trend: 'stable' },
    { id: '00891', name: 'Mike Johnson', risk: 'High', attendance: 38, avgGrade: 48, trend: 'declining' },
    { id: '01234', name: 'Emma Wilson', risk: 'Medium', attendance: 72, avgGrade: 69, trend: 'improving' }
  ];

  // Recent Activities
  const recentActivities = [
    { type: 'enrollment', message: 'New student enrolled in Computer Science', time: '5 mins ago', icon: Users },
    { type: 'payment', message: 'Payment received: $2,500 - Tuition Fees', time: '15 mins ago', icon: DollarSign },
    { type: 'alert', message: 'Low attendance alert for MAT-301', time: '1 hour ago', icon: AlertCircle },
    { type: 'course', message: 'New course published: Advanced AI', time: '2 hours ago', icon: BookOpen }
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Stats Card Component
  const StatsCard = ({ title, value, growth, icon: Icon, color }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          {growth && (
            <div className={`flex items-center mt-2 text-sm ${growth > 0 ? 'text-green-600' : 'text-red-600'}`}>
              <TrendingUp size={16} className={growth < 0 ? 'rotate-180' : ''} />
              <span className="ml-1">{Math.abs(growth)}%</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  );

  // AI Insight Card
  const AIInsightCard = ({ title, insight, confidence, recommendation }) => (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-200">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-gray-900">{title}</h4>
        <Brain className="text-purple-600" size={20} />
      </div>
      <p className="text-gray-700 mb-3">{insight}</p>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">Confidence: {confidence}%</span>
        <button className="text-sm text-purple-600 hover:text-purple-700 font-medium">
          {recommendation}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Welcome back, Administrator</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button className="relative p-2 text-gray-600 hover:text-gray-900">
                <Bell size={20} />
                <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-900">
                <Settings size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200 px-6">
        <nav className="flex space-x-8">
          {['overview', 'analytics', 'ai-insights', 'reports'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 px-1 border-b-2 font-medium text-sm capitalize transition-colors ${
                activeTab === tab
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.replace('-', ' ')}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-6">
        {/* Period Selector */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex gap-2">
            {['day', 'week', 'month', 'year'].map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedPeriod === period
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </button>
            ))}
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            <Download size={16} />
            Export Report
          </button>
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatsCard
                title="Total Students"
                value={stats.totalStudents.toLocaleString()}
                growth={stats.studentGrowth}
                icon={Users}
                color="bg-blue-500"
              />
              <StatsCard
                title="Total Professors"
                value={stats.totalProfessors}
                icon={GraduationCap}
                color="bg-green-500"
              />
              <StatsCard
                title="Active Courses"
                value={stats.totalCourses}
                icon={BookOpen}
                color="bg-purple-500"
              />
              <StatsCard
                title="Revenue (CFA)"
                value={stats.revenue.toLocaleString()}
                growth={stats.revenueGrowth}
                icon={DollarSign}
                color="bg-orange-500"
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Enrollment Prediction Chart */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Enrollment Forecast (AI Prediction)
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={enrollmentPrediction}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="actual" 
                      stroke="#3B82F6" 
                      strokeWidth={2}
                      dot={{ fill: '#3B82F6' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="predicted" 
                      stroke="#8B5CF6" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ fill: '#8B5CF6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Revenue Distribution */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <RePieChart>
                    <Pie
                      data={revenueData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ percentage }) => `${percentage.toFixed(1)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {revenueData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `CFA ${value.toLocaleString()}`} />
                    <Legend />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Risk Students Alert */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">At-Risk Students (AI Detection)</h3>
                <span className="text-sm text-gray-600">AI Confidence: 94%</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student ID</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Level</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attendance</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Avg Grade</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Trend</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {riskStudents.map((student) => (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{student.id}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{student.name}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                            student.risk === 'High' 
                              ? 'bg-red-100 text-red-800' 
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {student.risk}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">{student.attendance}%</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{student.avgGrade}%</td>
                        <td className="px-4 py-3">
                          <span className={`text-sm ${
                            student.trend === 'declining' 
                              ? 'text-red-600' 
                              : student.trend === 'improving' 
                              ? 'text-green-600' 
                              : 'text-gray-600'
                          }`}>
                            {student.trend}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                            Intervene
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Activities */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h3>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg ${
                      activity.type === 'enrollment' ? 'bg-blue-100' :
                      activity.type === 'payment' ? 'bg-green-100' :
                      activity.type === 'alert' ? 'bg-red-100' :
                      'bg-purple-100'
                    }`}>
                      <activity.icon size={16} className={
                        activity.type === 'enrollment' ? 'text-blue-600' :
                        activity.type === 'payment' ? 'text-green-600' :
                        activity.type === 'alert' ? 'text-red-600' :
                        'text-purple-600'
                      } />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-gray-900">{activity.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Department Performance */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Department Performance</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="department" angle={-45} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="avgGrade" fill="#3B82F6" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Course Completion Rates */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Completion Analysis</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Overall Completion Rate</span>
                  <span className="text-2xl font-bold text-gray-900">{stats.courseCompletion}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${stats.courseCompletion}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="mx-auto text-green-600 mb-2" size={24} />
                    <p className="text-2xl font-bold text-gray-900">892</p>
                    <p className="text-sm text-gray-600">Completed</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <XCircle className="mx-auto text-red-600 mb-2" size={24} />
                    <p className="text-2xl font-bold text-gray-900">124</p>
                    <p className="text-sm text-gray-600">Dropped Out</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ai-insights' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AIInsightCard
              title="Enrollment Trend Analysis"
              insight="Based on historical data and current trends, we predict a 15% increase in enrollments for the next semester, particularly in STEM programs."
              confidence={92}
              recommendation="Increase capacity →"
            />
            <AIInsightCard
              title="Revenue Optimization"
              insight="Late payment patterns suggest implementing an early-bird discount could increase on-time payments by 23% and improve cash flow."
              confidence={88}
              recommendation="View strategy →"
            />
            <AIInsightCard
              title="Student Success Prediction"
              insight="47 students show early warning signs of potential dropout. Intervention now could retain 75% of at-risk students."
              confidence={91}
              recommendation="Start intervention →"
            />
            <AIInsightCard
              title="Resource Allocation"
              insight="Computer Science department is operating at 95% capacity while Economics is at 60%. Consider resource reallocation."
              confidence={95}
              recommendation="Optimize resources →"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;