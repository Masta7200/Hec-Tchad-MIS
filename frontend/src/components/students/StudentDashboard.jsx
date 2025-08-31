import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  FileText, 
  Calendar, 
  Download,
  Upload,
  AlertCircle,
  TrendingUp,
  Plus,
  Eye,
  GraduationCap,
  CreditCard,
  Clock,
  CheckCircle,
  RefreshCw
} from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { studentApi } from '../../api/students.api';

const StudentDashboard = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('week');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch dashboard data from API
  const fetchStudentData = async (period = selectedPeriod) => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch main dashboard data
      const dashboardData = await studentApi.getDashboardData(period);
      
      // Fetch additional data in parallel
      const [
        enrolledCourses,
        assignments,
        pendingPayments,
        schedule,
        performanceData
      ] = await Promise.allSettled([
        studentApi.getEnrolledCourses(),
        studentApi.getAssignments('pending'),
        studentApi.getPendingPayments(),
        studentApi.getSchedule(),
        studentApi.getPerformanceAnalytics(period)
      ]);

      // Process and combine data
      const processedData = {
        // Main stats from dashboard API
        totalCourses: dashboardData.total_courses || 0,
        completedAssignments: dashboardData.completed_assignments || 0,
        pendingPayments: dashboardData.pending_payments || 0,
        currentGPA: dashboardData.current_gpa || 0.0,
        
        // Performance data for charts
        performanceData: dashboardData.performance_data || [],
        gradeDistribution: dashboardData.grade_distribution || [],
        recentActivities: dashboardData.recent_activities || [],
        upcomingClasses: dashboardData.upcoming_classes || [],
        
        // Additional processed data
        enrolledCoursesData: enrolledCourses.status === 'fulfilled' ? enrolledCourses.value : [],
        pendingAssignments: assignments.status === 'fulfilled' ? assignments.value : [],
        paymentData: pendingPayments.status === 'fulfilled' ? pendingPayments.value : [],
        scheduleData: schedule.status === 'fulfilled' ? schedule.value : [],
        analytics: performanceData.status === 'fulfilled' ? performanceData.value : null
      };

      setStats(processedData);
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch student data');
      console.error('Error fetching student data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchStudentData();
  }, []);

  // Handle period change
  const handlePeriodChange = async (period) => {
    setSelectedPeriod(period);
    setRefreshing(true);
    await fetchStudentData(period);
  };

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchStudentData();
  };

  // Handle export report
  const handleExportReport = async () => {
    try {
      setLoading(true);
      const blob = await studentApi.downloadTranscript();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `transcript_${new Date().getTime()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
    } catch (err) {
      console.error('Error exporting transcript:', err);
      alert('Failed to export transcript. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle navigation to different sections
  const handleNavigation = (section) => {
    // This will be implemented based on your routing setup
    console.log(`Navigate to ${section}`);
    // Example: navigate(`/student/${section}`);
  };

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Stats Card Component
  const StatsCard = ({ title, value, growth, icon: Icon, color, suffix = '', onClick }) => (
    <div 
      className={`bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow ${
        onClick ? 'cursor-pointer' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <h3 className="text-2xl font-bold text-gray-900">{value}{suffix}</h3>
          {growth !== undefined && (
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

  // Loading state
  if (loading && !stats) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading student dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !stats) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={() => fetchStudentData()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2 mx-auto"
          >
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header with Period Selector and Actions */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex gap-2">
          {['day', 'week', 'month', 'year'].map((period) => (
            <button
              key={period}
              onClick={() => handlePeriodChange(period)}
              disabled={refreshing}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50'
              }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
          {/* <button 
            onClick={handleExportReport}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <Download size={16} />
            Export Transcript
          </button> */}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatsCard
          title="Enrolled Courses"
          value={stats?.totalCourses || 0}
          icon={BookOpen}
          color="bg-blue-500"
          onClick={() => handleNavigation('courses')}
        />
        <StatsCard
          title="Completed Assignments"
          value={stats?.completedAssignments || 0}
          icon={FileText}
          color="bg-green-500"
          onClick={() => handleNavigation('assignments')}
        />
        <StatsCard
          title="Pending Payments"
          value={stats?.pendingPayments || 0}
          icon={CreditCard}
          color="bg-orange-500"
          onClick={() => handleNavigation('payments')}
        />
        <StatsCard
          title="Current GPA"
          value={stats?.currentGPA ? stats.currentGPA.toFixed(2) : '0.00'}
          icon={GraduationCap}
          color="bg-purple-500"
          suffix="/4.0"
          onClick={() => handleNavigation('grades')}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Course Performance Chart */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Course Performance</h3>
          {stats?.performanceData?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={stats.performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="course" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="grade" fill="#3B82F6" name="Grade %" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <p>No performance data available</p>
            </div>
          )}
        </div>

        {/* Grade Distribution */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Grade Distribution</h3>
          {stats?.gradeDistribution?.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.gradeDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ percentage }) => `${percentage}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {stats.gradeDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">
              <p>No grade distribution data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Recent Activities</h3>
          <button 
            onClick={() => handleNavigation('activities')}
            className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Eye size={16} />
            View All
          </button>
        </div>
        
        {stats?.recentActivities?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Activity</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course/Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score/Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {stats.recentActivities.map((activity) => (
                  <tr key={activity.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 ${
                          activity.type === 'assignment' ? 'bg-blue-500' : 'bg-green-500'
                        }`}>
                          {activity.type === 'assignment' ? (
                            <FileText className="h-4 w-4 text-white" />
                          ) : (
                            <CreditCard className="h-4 w-4 text-white" />
                          )}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{activity.description || activity.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">{activity.course || 'N/A'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        activity.status === 'completed' || activity.status === 'submitted' || activity.status === 'paid'
                          ? 'bg-green-100 text-green-800'
                          : activity.status === 'pending'
                          ? 'bg-orange-100 text-orange-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {activity.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {activity.score ? (
                        <span className="text-sm font-medium text-green-600">{activity.score}%</span>
                      ) : activity.amount ? (
                        <span className="text-sm font-medium text-blue-600">{activity.amount.toLocaleString()} FCFA</span>
                      ) : (
                        <span className="text-sm text-gray-500">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">{activity.date}</td>
                    <td className="px-4 py-3">
                      <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No recent activities found</p>
          </div>
        )}
      </div>

      {/* Today's Schedule */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Today's Schedule</h3>
          <button 
            onClick={() => handleNavigation('schedule')}
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View Full Schedule
          </button>
        </div>
        
        {stats?.upcomingClasses?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.upcomingClasses.map((class_) => (
              <div key={class_.id} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-blue-600">{class_.course}</span>
                  <span className="text-xs text-gray-500">{class_.time}</span>
                </div>
                <h4 className="font-medium text-gray-900 mb-1">{class_.course_name}</h4>
                <p className="text-sm text-gray-600 mb-1">{class_.room}</p>
                <p className="text-sm text-gray-600 mb-2">{class_.professor}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">
                    <Clock className="inline h-3 w-3 mr-1" />
                    {class_.time}
                  </span>
                  <button className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <p>No classes scheduled for today</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center mb-4">
            <div className="p-2 bg-blue-100 rounded-lg mr-3">
              <BookOpen className="h-6 w-6 text-blue-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900">Course Registration</h4>
          </div>
          <p className="text-gray-600 mb-4">Register for new courses or manage your current enrollments.</p>
          <button 
            onClick={() => handleNavigation('courses')}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Manage Courses
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center mb-4">
            <div className="p-2 bg-green-100 rounded-lg mr-3">
              <CreditCard className="h-6 w-6 text-green-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900">Payment Center</h4>
          </div>
          <p className="text-gray-600 mb-4">Pay tuition fees, view payment history, and manage financial aid.</p>
          <button 
            onClick={() => handleNavigation('payments')}
            className="w-full bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors"
          >
            Make Payment
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center mb-4">
            <div className="p-2 bg-purple-100 rounded-lg mr-3">
              <GraduationCap className="h-6 w-6 text-purple-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900">Academic Records</h4>
          </div>
          <p className="text-gray-600 mb-4">View grades, download transcripts, and track academic progress.</p>
          <button 
            onClick={() => handleNavigation('grades')}
            className="w-full bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
          >
            View Records
          </button>
        </div>
      </div>

      {/* Error Toast */}
      {error && stats && (
        <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg">
          <p className="text-sm">{error}</p>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;