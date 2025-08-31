import React, { useState, useEffect, useCallback } from 'react';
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
  Settings,
  FileText,
  RefreshCw
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart as RePieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar } from 'recharts';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import autoTable from 'jspdf-autotable'; // Explicitly import autoTable

// Mock adminAPI for demo - replace with your actual import
const adminAPI = {
  getDashboardStats: () => Promise.resolve({
    total_students: 7,
    total_professors: 3,
    total_courses: 11,
    total_revenue: 2847500,
    student_growth: 12.5,
    revenue_growth: 8.3,
    course_completion_rate: 87.8,
    satisfaction_rate: 94.2
  }),
  getEnrollmentPredictions: () => Promise.resolve([
    { month: 'Jan', actual: 1150, predicted: 1180 },
    { month: 'Feb', actual: 1200, predicted: 1220 },
    { month: 'Mar', actual: 1247, predicted: 1250 },
    { month: 'Apr', predicted: 1320 },
    { month: 'May', predicted: 1380 },
    { month: 'Jun', predicted: 1450 }
  ]),
  getRiskStudents: () => Promise.resolve([
    { id: '00014', name: 'Yahya Mahamat', risk: 'High', attendance: 45, avgGrade: 52, trend: 'declining' },
    { id: '00011', name: 'abakar ali', risk: 'Medium', attendance: 68, avgGrade: 65, trend: 'stable' },
    { id: '00012', name: 'Kevin Mugisha', risk: 'High', attendance: 38, avgGrade: 48, trend: 'declining' },
  ]),
  getPerformanceAnalytics: () => Promise.resolve([
    { department: 'Computer Science', avgGrade: 85, students: 320 },
    { department: 'Business Admin', avgGrade: 82, students: 280 },
    { department: 'Engineering', avgGrade: 88, students: 240 },
  ]),
  exportData: async (dataType, format, data) => {
  // Prepare data based on dataType
  let exportData, headers, title;
  switch (dataType) {
    case 'dashboard':
      title = 'Dashboard Summary';
      headers = [
        'Total Students',
        'Total Professors',
        'Total Courses',
        'Revenue (XAF)',
        'Student Growth (%)',
        'Revenue Growth (%)',
        'Course Completion (%)',
        'Satisfaction Rate (%)'
      ];
      exportData = [
        {
          'Total Students': data.stats.totalStudents,
          'Total Professors': data.stats.totalProfessors,
          'Total Courses': data.stats.totalCourses,
          'Revenue (XAF)': data.stats.revenue,
          'Student Growth (%)': data.stats.studentGrowth,
          'Revenue Growth (%)': data.stats.revenueGrowth,
          'Course Completion (%)': data.stats.courseCompletion,
          'Satisfaction Rate (%)': data.stats.satisfactionRate,
        }
      ];
      break;
    case 'students':
      title = 'At-Risk Students Report';
      headers = ['Student ID', 'Name', 'Risk Level', 'Attendance (%)', 'Average Grade (%)', 'Trend'];
      exportData = (data.riskStudents || []).map(student => ({
        'Student ID': student.id,
        'Name': student.name,
        'Risk Level': student.risk,
        'Attendance (%)': student.attendance,
        'Average Grade (%)': student.avgGrade,
        'Trend': student.trend,
      }));
      break;
    case 'financial':
      title = 'Revenue Distribution Report';
      headers = ['Category', 'Value (XAF)', 'Percentage (%)'];
      exportData = data.revenueData.map(item => ({
        'Category': item.name,
        'Value (XAF)': item.value,
        'Percentage (%)': item.percentage,
      }));
      break;
    case 'courses':
      title = 'Course Performance Report';
      headers = ['Department', 'Average Grade (%)', 'Students'];
      exportData = data.performanceData.map(item => ({
        'Department': item.department,
        'Average Grade (%)': item.avgGrade,
        'Students': item.students,
      }));
      break;
    case 'ai-insights':
      title = 'AI Insights Report';
      headers = ['Insight', 'Description', 'Confidence (%)'];
      exportData = [
        {
          'Insight': 'Enrollment Trend Analysis',
          'Description': 'Predicted 15% increase in enrollments for next semester.',
          'Confidence (%)': 92
        },
        {
          'Insight': 'Revenue Optimization',
          'Description': 'Early-bird discount could increase on-time payments by 23%.',
          'Confidence (%)': 88
        },
        {
          'Insight': 'Student Success Prediction',
          'Description': `${data.riskStudents.length} students show early warning signs of potential dropout.`,
          'Confidence (%)': 91
        },
        {
          'Insight': 'Resource Allocation',
          'Description': 'Computer Science at 95% capacity, Economics at 60%.',
          'Confidence (%)': 95
        },
        {
          'Insight': 'Course Performance Analysis',
          'Description': 'Advanced Mathematics courses show 15% lower completion rates.',
          'Confidence (%)': 87
        },
        {
          'Insight': 'Seasonal Enrollment Patterns',
          'Description': '30% spike in online course enrollments during holiday periods.',
          'Confidence (%)': 94
        }
      ];
      break;
    default:
      throw new Error('Invalid data type for export');
  }

  if (format === 'csv') {
    const csv = Papa.unparse(exportData);
    return new Blob([csv], { type: 'text/csv;charset=utf-8' });
  } else if (format === 'xlsx') {
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, dataType.charAt(0).toUpperCase() + dataType.slice(1));
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    return new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  } else if (format === 'pdf') {
    const doc = new jsPDF();
    
    // Add logo (base64-encoded)
    const logoBase64 = 'data:image/png;base64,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'; // Replace with your base64 string
    const logoWidth = 100; // Width in mm
    const logoHeight = 20; // Height in mm (adjust based on aspect ratio)
    const logoX = 40; // X position
    const logoY = 15; // Y position

    try {
      doc.addImage(logoBase64, 'PNG', logoX, logoY, logoWidth, logoHeight);
    } catch (error) {
      console.error('Failed to add logo to PDF:', error);
    }

    // Add title and metadata
    doc.setFontSize(16);
    doc.text(title, 14, logoY + logoHeight + 10);
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, logoY + logoHeight + 16);
    doc.text(`Period: ${data.period || 'N/A'}`, 14, logoY + logoHeight + 22);

    // Add table
    autoTable(doc, {
      head: [headers],
      body: exportData.map(row => headers.map(header => row[header] || 'N/A')),
      startY: logoY + logoHeight + 30,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246], textColor: 255, fontSize: 10 },
      bodyStyles: { fontSize: 8 },
      columnStyles: headers.reduce((acc, _, index) => ({
        ...acc,
        [index]: { cellWidth: 180 / headers.length }
      }), {}),
      didDrawPage: (data) => {
        doc.setFontSize(8);
        doc.text(
          `Page ${data.pageNumber} | Admin Dashboard Report`,
          14,
          doc.internal.pageSize.height - 10
        );
      }
    });


    return new Blob([doc.output('blob')], { type: 'application/pdf' });
  } else {
    throw new Error('Unsupported format');
  }
},
  generateReport: (type, params) => Promise.resolve({ success: true, message: 'Report generated successfully' })
};

const AdminDashboard = () => {
  // State management
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [enrollmentPrediction, setEnrollmentPrediction] = useState([]);
  const [riskStudents, setRiskStudents] = useState([]);
  const [performanceData, setPerformanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState(null);

  // Load data function
  const loadData = useCallback(async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) setRefreshing(true);
      setError(null);

      const [
        dashboardStats,
        enrollmentData,
        riskStudentData,
        performanceAnalytics
      ] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getEnrollmentPredictions(),
        adminAPI.getRiskStudents(),
        adminAPI.getPerformanceAnalytics()
      ]);

      // Map backend data to frontend format
      setStats({
        totalStudents: dashboardStats.total_students || 0,
        totalProfessors: dashboardStats.total_professors || 0,
        totalCourses: dashboardStats.total_courses || 0,
        revenue: dashboardStats.total_revenue || 0,
        studentGrowth: dashboardStats.student_growth || 0,
        revenueGrowth: dashboardStats.revenue_growth || 0,
        courseCompletion: dashboardStats.course_completion_rate || 0,
        satisfactionRate: dashboardStats.satisfaction_rate || 0,
      });

      setEnrollmentPrediction(enrollmentData);
      setRiskStudents(riskStudentData);
      setPerformanceData(performanceAnalytics);

    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh data when period changes
  useEffect(() => {
    loadData(true);
  }, [selectedPeriod, loadData]);

  // Export functionality
  const handleExport = async (dataType = 'dashboard', format = 'csv') => {
  console.log(`Exporting ${dataType} as ${format}`);
  try {
    setRefreshing(true);
    const timeout = setTimeout(() => {
      setRefreshing(false);
      console.error('Export timed out');
      setNotifications(prev => [...prev, {
        id: Date.now(),
        type: 'error',
        message: 'Export timed out. Please try again.'
      }]);
    }, 10000); // 10 seconds timeout
    const reportParams = {
      period: selectedPeriod,
      tab: activeTab,
      search: searchQuery,
      timestamp: new Date().toISOString()
    };
    console.log('Report params:', reportParams);
    const reportResponse = await adminAPI.generateReport('dashboard_export', reportParams);
    console.log('Report response:', reportResponse);
    if (reportResponse.success) {
      const exportData = {
        stats,
        enrollmentPrediction,
        riskStudents,
        performanceData,
        revenueData,
        period: selectedPeriod
      };
      console.log('Export data:', exportData);
      const blob = await adminAPI.exportData(dataType, format, exportData);
      console.log('Blob created:', blob);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `admin_dashboard_${dataType}_${selectedPeriod}_${new Date().toISOString().split('T')[0]}.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      setNotifications(prev => [...prev, {
        id: Date.now(),
        type: 'success',
        message: `Report exported successfully as ${format.toUpperCase()}!`
      }]);
    } else {
      throw new Error('Report generation failed');
    }
    clearTimeout(timeout);
  } catch (error) {
    console.error(`Export failed for ${dataType} as ${format}:`, error);
    setNotifications(prev => [...prev, {
      id: Date.now(),
      type: 'error',
      message: `Export failed for ${format.toUpperCase()}. Please try again.`
    }]);
  } finally {
    setRefreshing(false);
  }
};

  // Student intervention action
  const handleIntervention = async (studentId, studentName) => {
    try {
      // You can implement this based on your backend intervention system
      setNotifications(prev => [...prev, {
        id: Date.now(),
        type: 'info',
        message: `Intervention initiated for ${studentName} (ID: ${studentId})`
      }]);
    } catch (error) {
      console.error('Intervention failed:', error);
      setNotifications(prev => [...prev, {
        id: Date.now(),
        type: 'error',
        message: 'Intervention failed. Please try again.'
      }]);
    }
  };

  // Filter functions
  const filteredRiskStudents = riskStudents.filter(
    s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
         s.id.includes(searchQuery)
  );

  // Revenue data - this should come from your backend
  const revenueData = [
    { name: 'Tuition Fees', value: stats?.revenue * 0.632 || 0, percentage: 63.2 },
    { name: 'Online Courses', value: stats?.revenue * 0.158 || 0, percentage: 15.8 },
    { name: 'Examinations', value: stats?.revenue * 0.112 || 0, percentage: 11.2 },
    { name: 'Late Fees', value: stats?.revenue * 0.063 || 0, percentage: 6.3 },
    { name: 'Other', value: stats?.revenue * 0.035 || 0, percentage: 3.5 }
  ];

  // Recent Activities - this should come from your backend
  const recentActivities = [
    { type: 'enrollment', message: 'New student enrolled in Computer Science', time: '5 mins ago', icon: Users },
    { type: 'payment', message: 'Payment received: CFA 2,500,000 - Tuition Fees', time: '15 mins ago', icon: DollarSign },
    { type: 'alert', message: 'Low attendance alert for MAT-301', time: '1 hour ago', icon: AlertCircle },
    { type: 'course', message: 'New course published: Advanced AI', time: '2 hours ago', icon: BookOpen }
  ];

  const filteredActivities = recentActivities.filter(
    a => a.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  const formatCFA = (value) => new Intl.NumberFormat('fr-FR', { 
    style: 'currency', 
    currency: 'XAF', 
    maximumFractionDigits: 0 
  }).format(value);

  // Notification component
  const NotificationToast = ({ notification, onClose }) => (
    <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-sm transition-all duration-300 ${
      notification.type === 'success' ? 'bg-green-500 text-white' :
      notification.type === 'error' ? 'bg-red-500 text-white' :
      'bg-blue-500 text-white'
    }`}>
      <div className="flex items-center justify-between">
        <p className="text-sm">{notification.message}</p>
        <button onClick={() => onClose(notification.id)} className="ml-2 text-white hover:text-gray-200">
          <XCircle size={16} />
        </button>
      </div>
    </div>
  );

  // Stats Card Component
  const StatsCard = ({ title, value, growth, icon: Icon, color, loading }) => (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          {loading ? (
            <div className="h-8 bg-gray-200 rounded animate-pulse w-20"></div>
          ) : (
            <h3 className="text-2xl font-bold text-gray-900">{value}</h3>
          )}
          {growth !== undefined && !loading && (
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
  const AIInsightCard = ({ title, insight, confidence, recommendation, onClick }) => (
    <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-6 border border-purple-200">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-gray-900">{title}</h4>
        <Brain className="text-purple-600" size={20} />
      </div>
      <p className="text-gray-700 mb-3">{insight}</p>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-600">Confidence: {confidence}%</span>
        <button 
          onClick={onClick}
          className="text-sm text-purple-600 hover:text-purple-700 font-medium transition-colors"
        >
          {recommendation}
        </button>
      </div>
    </div>
  );

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4 text-blue-600" size={32} />
          <p className="text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !stats) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto mb-4 text-red-600" size={32} />
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => loadData()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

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
                  placeholder="Search students, activities..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              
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
  <div className="flex gap-2">
    <button 
      onClick={() => handleExport('dashboard', 'csv')}
      disabled={refreshing}
      className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
    >
      <Download size={16} />
      Export CSV
    </button>
    <button 
      onClick={() => handleExport('dashboard', 'xlsx')}
      disabled={refreshing}
      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
    >
      <FileText size={16} />
      Export Excel
    </button>
    <button 
      onClick={() => handleExport('dashboard', 'pdf')}
      disabled={refreshing}
      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
    >
      <FileText size={16} />
      Export PDF
    </button>
  </div>
</div>

        {activeTab === 'overview' && (
          <>
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatsCard
                title="Total Students"
                value={stats?.totalStudents?.toLocaleString() || '0'}
                growth={stats?.studentGrowth}
                icon={Users}
                color="bg-blue-500"
                loading={refreshing}
              />
              <StatsCard
                title="Total Professors"
                value={stats?.totalProfessors?.toString() || '0'}
                icon={GraduationCap}
                color="bg-green-500"
                loading={refreshing}
              />
              <StatsCard
                title="Active Courses"
                value={stats?.totalCourses?.toString() || '0'}
                icon={BookOpen}
                color="bg-purple-500"
                loading={refreshing}
              />
              <StatsCard
                title="Revenue (CFA)"
                value={stats?.revenue ? formatCFA(stats.revenue) : 'CFA 0'}
                growth={stats?.revenueGrowth}
                icon={DollarSign}
                color="bg-orange-500"
                loading={refreshing}
              />
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <AlertCircle className="text-red-600 mr-2" size={20} />
                  <p className="text-red-800">{error}</p>
                </div>
              </div>
            )}

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Enrollment Prediction Chart */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Enrollment Forecast (AI Prediction)
                  </h3>
                  {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
                </div>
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
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Revenue Distribution</h3>
                  {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
                </div>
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
                    <Tooltip formatter={(value) => formatCFA(value)} />
                    <Legend />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Risk Students Alert */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">At-Risk Students (AI Detection)</h3>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">AI Confidence: 94%</span>
                  {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
                </div>
              </div>
              {filteredRiskStudents.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="mx-auto text-green-500 mb-2" size={32} />
                  <p className="text-gray-600">
                    {searchQuery ? 'No matching at-risk students found' : 'No at-risk students detected'}
                  </p>
                </div>
              ) : (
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
                      {filteredRiskStudents.map((student) => (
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
                            <button 
                              onClick={() => handleIntervention(student.id, student.name)}
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors"
                            >
                              Intervene
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Recent Activities</h3>
                {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
              </div>
              <div className="space-y-4">
                {filteredActivities.length === 0 ? (
                  <div className="text-center py-4">
                    <p className="text-gray-600">No activities match your search</p>
                  </div>
                ) : (
                  filteredActivities.map((activity, index) => (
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
                  ))
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Department Performance */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Department Performance</h3>
                {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
              </div>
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
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Course Completion Analysis</h3>
                {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Overall Completion Rate</span>
                  <span className="text-2xl font-bold text-gray-900">
                    {stats?.courseCompletion ? `${stats.courseCompletion.toFixed(1)}%` : '0%'}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${stats?.courseCompletion || 0}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="mx-auto text-green-600 mb-2" size={24} />
                    <p className="text-2xl font-bold text-gray-900">
                      {stats?.totalStudents ? Math.floor(stats.totalStudents * (stats.courseCompletion / 100)) : 0}
                    </p>
                    <p className="text-sm text-gray-600">Completed</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <XCircle className="mx-auto text-red-600 mb-2" size={24} />
                    <p className="text-2xl font-bold text-gray-900">
                      {stats?.totalStudents ? Math.floor(stats.totalStudents * ((100 - stats.courseCompletion) / 100)) : 0}
                    </p>
                    <p className="text-sm text-gray-600">Dropped Out</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Student Satisfaction */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Student Satisfaction</h3>
                {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
              </div>
              <div className="flex items-center justify-center">
                <ResponsiveContainer width="100%" height={200}>
                  <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" 
                    data={[{ name: 'Satisfaction', value: stats?.satisfactionRate || 0, fill: '#10B981' }]}>
                    <RadialBar dataKey="value" cornerRadius={10} fill="#10B981" />
                    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" className="text-2xl font-bold fill-gray-900">
                      {stats?.satisfactionRate ? `${stats.satisfactionRate.toFixed(1)}%` : '0%'}
                    </text>
                  </RadialBarChart>
                </ResponsiveContainer>
              </div>
              <p className="text-center text-sm text-gray-600 mt-2">Overall Student Satisfaction Rate</p>
            </div>

            {/* Revenue Trends */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Revenue Trends</h3>
                {refreshing && <RefreshCw className="animate-spin text-gray-400" size={16} />}
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Current Period Revenue</p>
                    <p className="text-xl font-bold text-gray-900">
                      {stats?.revenue ? formatCFA(stats.revenue) : 'CFA 0'}
                    </p>
                  </div>
                  <div className={`flex items-center text-sm ${
                    (stats?.revenueGrowth || 0) > 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    <TrendingUp size={16} className={(stats?.revenueGrowth || 0) < 0 ? 'rotate-180' : ''} />
                    <span className="ml-1">{Math.abs(stats?.revenueGrowth || 0)}%</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-gray-500">Projected</p>
                    <p className="font-semibold text-sm">
                      {stats?.revenue ? formatCFA(stats.revenue * 1.1) : 'CFA 0'}
                    </p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-gray-500">Target</p>
                    <p className="font-semibold text-sm">
                      {stats?.revenue ? formatCFA(stats.revenue * 1.15) : 'CFA 0'}
                    </p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded">
                    <p className="text-xs text-gray-500">Last Period</p>
                    <p className="font-semibold text-sm">
                      {stats?.revenue ? formatCFA(stats.revenue * 0.92) : 'CFA 0'}
                    </p>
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
              onClick={() => setNotifications(prev => [...prev, {
                id: Date.now(),
                type: 'info',
                message: 'Capacity planning report generated'
              }])}
            />
            <AIInsightCard
              title="Revenue Optimization"
              insight="Late payment patterns suggest implementing an early-bird discount could increase on-time payments by 23% and improve cash flow."
              confidence={88}
              recommendation="View strategy →"
              onClick={() => setNotifications(prev => [...prev, {
                id: Date.now(),
                type: 'info',
                message: 'Revenue optimization strategy created'
              }])}
            />
            <AIInsightCard
              title="Student Success Prediction"
              insight={`${filteredRiskStudents.length} students show early warning signs of potential dropout. Intervention now could retain 75% of at-risk students.`}
              confidence={91}
              recommendation="Start intervention →"
              onClick={() => {
                // Trigger intervention for all at-risk students
                filteredRiskStudents.forEach(student => {
                  handleIntervention(student.id, student.name);
                });
              }}
            />
            <AIInsightCard
              title="Resource Allocation"
              insight="Computer Science department is operating at 95% capacity while Economics is at 60%. Consider resource reallocation."
              confidence={95}
              recommendation="Optimize resources →"
              onClick={() => setNotifications(prev => [...prev, {
                id: Date.now(),
                type: 'info',
                message: 'Resource allocation plan generated'
              }])}
            />
            <AIInsightCard
              title="Course Performance Analysis"
              insight="Advanced Mathematics courses show 15% lower completion rates. Recommend adding supplementary tutoring sessions."
              confidence={87}
              recommendation="Implement support →"
              onClick={() => setNotifications(prev => [...prev, {
                id: Date.now(),
                type: 'info',
                message: 'Tutoring program recommendation created'
              }])}
            />
            <AIInsightCard
              title="Seasonal Enrollment Patterns"
              insight="Historical data shows 30% spike in online course enrollments during holiday periods. Prepare additional server capacity."
              confidence={94}
              recommendation="Scale infrastructure →"
              onClick={() => setNotifications(prev => [...prev, {
                id: Date.now(),
                type: 'info',
                message: 'Infrastructure scaling plan initiated'
              }])}
            />
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-6">Generate Reports</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Student Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
  <div className="flex items-center mb-3">
    <Users className="text-blue-600 mr-2" size={20} />
    <h4 className="font-medium text-gray-900">Student Report</h4>
  </div>
  <p className="text-sm text-gray-600 mb-4">
    Comprehensive student enrollment, performance, and demographic data.
  </p>
  <div className="flex gap-2">
    <button 
      onClick={() => handleExport('students', 'csv')}
      disabled={refreshing}
      className="flex-1 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
    >
      CSV
    </button>
    <button 
      onClick={() => handleExport('students', 'xlsx')}
      disabled={refreshing}
      className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
    >
      Excel
    </button>
    <button 
      onClick={() => handleExport('students', 'pdf')}
      disabled={refreshing}
      className="flex-1 px-3 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
    >
      PDF
    </button>
  </div>
</div>

                {/* Financial Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <DollarSign className="text-green-600 mr-2" size={20} />
                    <h4 className="font-medium text-gray-900">Financial Report</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Revenue analysis, payment tracking, and financial forecasting.
                  </p>
                  <button 
                    onClick={() => handleExport('financial', 'xlsx')}
                    disabled={refreshing}
                    className="w-full px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                  >
                    Generate Report
                  </button>
                </div>

                {/* Course Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <BookOpen className="text-purple-600 mr-2" size={20} />
                    <h4 className="font-medium text-gray-900">Course Report</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Course performance, completion rates, and curriculum analysis.
                  </p>
                  <button 
                    onClick={() => handleExport('courses', 'xlsx')}
                    disabled={refreshing}
                    className="w-full px-3 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 disabled:opacity-50 transition-colors"
                  >
                    Generate Report
                  </button>
                </div>

                {/* Performance Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <BarChart3 className="text-orange-600 mr-2" size={20} />
                    <h4 className="font-medium text-gray-900">Performance Report</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Department performance metrics and comparative analysis.
                  </p>
                  <button 
                    onClick={() => handleExport('performance', 'xlsx')}
                    disabled={refreshing}
                    className="w-full px-3 py-2 bg-orange-600 text-white text-sm rounded-lg hover:bg-orange-700 disabled:opacity-50 transition-colors"
                  >
                    Generate Report
                  </button>
                </div>

                {/* AI Insights Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <Brain className="text-indigo-600 mr-2" size={20} />
                    <h4 className="font-medium text-gray-900">AI Insights Report</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    AI-generated predictions, recommendations, and trend analysis.
                  </p>
                  <button 
                    onClick={() => handleExport('ai-insights', 'pdf')}
                    disabled={refreshing}
                    className="w-full px-3 py-2 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    Generate Report
                  </button>
                </div>

                {/* Custom Report */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center mb-3">
                    <Settings className="text-gray-600 mr-2" size={20} />
                    <h4 className="font-medium text-gray-900">Custom Report</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-4">
                    Build custom reports with specific metrics and filters.
                  </p>
                  <button 
                    onClick={() => setNotifications(prev => [...prev, {
                      id: Date.now(),
                      type: 'info',
                      message: 'Custom report builder coming soon!'
                    }])}
                    className="w-full px-3 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    Build Custom
                  </button>
                </div>
              </div>
            </div>

            {/* Recent Reports */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Reports</h3>
              <div className="space-y-3">
                {[
                  { name: 'Monthly Student Report', date: '2 hours ago', type: 'Excel', size: '2.4 MB' },
                  { name: 'Financial Analysis Q1', date: '1 day ago', type: 'PDF', size: '1.8 MB' },
                  { name: 'Course Performance Review', date: '3 days ago', type: 'Excel', size: '3.2 MB' },
                  { name: 'AI Insights Weekly', date: '1 week ago', type: 'PDF', size: '5.1 MB' }
                ].map((report, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <FileText className="text-gray-400 mr-3" size={20} />
                      <div>
                        <p className="text-sm font-medium text-gray-900">{report.name}</p>
                        <p className="text-xs text-gray-500">{report.date} • {report.type} • {report.size}</p>
                      </div>
                    </div>
                    <button
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                      onClick={() => {
                        setNotifications(prev => [
                          ...prev,
                          {
                            id: Date.now(),
                            type: 'info',
                            message: `Downloading ${report.name}...`
                          }
                        ]);
                        // TODO: Implement actual download logic here if you have file URLs
                      }}
                    >
                      Download
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;