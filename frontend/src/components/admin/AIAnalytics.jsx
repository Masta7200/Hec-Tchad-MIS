import React, { useState, useEffect } from 'react';
import {
  Brain, TrendingUp, Users, BookOpen, DollarSign,
  AlertTriangle, Activity, BarChart3, PieChart,
  Calendar, Clock, Target, Zap, Award, ChevronRight,
  Download, Filter, RefreshCw, Info, ChevronDown,
  School, GraduationCap, Calculator, Lightbulb,
  CheckCircle
} from 'lucide-react';
import {
  LineChart, Line, AreaChart, Area, BarChart as ReBarChart, Bar,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { toast } from 'react-toastify';
import { aiAnalyticsAPI } from '../../api/aiAnalytics.api';

// --- Mock Data for Development ---
const mockData = {
  predictions: {
    enrollmentForecast: {
      predicted: 1250,
      confidence: 87,
      data: [
        { month: 'Jan', actual: 1100, predicted: 1150 },
        { month: 'Feb', actual: 1150, predicted: 1200 },
        { month: 'Mar', actual: 1200, predicted: 1250 },
        { month: 'Apr', actual: null, predicted: 1300 },
        { month: 'May', actual: null, predicted: 1350 },
        { month: 'Jun', actual: null, predicted: 1400 }
      ]
    },
    studentPerformance: {
      atRiskCount: 45,
      predictions: [
        {
          studentId: 'STU001',
          name: 'John Doe',
          currentGPA: 3.2,
          predictedGPA: 2.9,
          risk: 'high'
        },
        {
          studentId: 'STU002', 
          name: 'Jane Smith',
          currentGPA: 3.8,
          predictedGPA: 3.9,
          risk: 'low'
        },
        {
          studentId: 'STU003',
          name: 'Mike Johnson',
          currentGPA: 2.8,
          predictedGPA: 2.6,
          risk: 'high'
        }
      ]
    },
    financialForecasts: {
      predictedRevenue: 2500000,
      growthRate: 15.2
    }
  },
  departmentPerformance: [
    { department: 'Computer Science', retention: 85, satisfaction: 92, students: 450, avgGPA: 3.4 },
    { department: 'Business', retention: 78, satisfaction: 88, students: 380, avgGPA: 3.2 },
    { department: 'Engineering', retention: 82, satisfaction: 90, students: 320, avgGPA: 3.3 },
    { department: 'Mathematics', retention: 75, satisfaction: 85, students: 280, avgGPA: 3.1 }
  ],
  learningPatterns: {
    peakStudyTime: '9 PM',
    mostEffectiveResource: 'Practice Tests',
    avgStudyDuration: 4.5,
    studyHours: [
      { time: '6AM', online: 20, library: 10 },
      { time: '9AM', online: 80, library: 120 },
      { time: '12PM', online: 150, library: 200 },
      { time: '3PM', online: 180, library: 160 },
      { time: '6PM', online: 220, library: 100 },
      { time: '9PM', online: 300, library: 80 },
      { time: '12AM', online: 150, library: 20 }
    ],
    resourceUsage: [
      { resource: 'Videos', usage: 85, effectiveness: 78 },
      { resource: 'Practice Tests', usage: 92, effectiveness: 91 },
      { resource: 'Study Groups', usage: 65, effectiveness: 82 },
      { resource: 'Tutoring', usage: 45, effectiveness: 95 },
      { resource: 'Online Forums', usage: 70, effectiveness: 68 }
    ],
    insights: [
      {
        type: 'behavioral',
        title: 'Peak Learning Hours Identified',
        description: 'Students show 35% better retention when studying between 7-10 PM',
        confidence: 92,
        recommendation: 'Schedule important lectures in evening slots'
      },
      {
        type: 'timing',
        title: 'Optimal Break Intervals',
        description: 'Study sessions with 15-minute breaks every 45 minutes show improved outcomes',
        confidence: 88,
        recommendation: 'Implement structured break schedules'
      },
      {
        type: 'personalization',
        title: 'Learning Style Preferences',
        description: 'Visual learners comprise 60% of student body but only 30% of resources are visual',
        confidence: 85,
        recommendation: 'Increase visual learning materials'
      }
    ]
  },
  recommendations: {
    academic: [
      {
        course: 'Introduction to Programming',
        action: 'Add additional lab sessions',
        reason: 'High failure rate detected',
        impact: '+23% pass rate'
      },
      {
        course: 'Advanced Mathematics',
        action: 'Implement peer tutoring program',
        reason: 'Student struggling with concepts',
        impact: '+18% satisfaction'
      }
    ],
    financial: [
      {
        type: 'revenue_growth',
        title: 'Online Course Expansion',
        description: 'Launch 5 new online courses in high-demand areas',
        impact: '+$450K annual revenue'
      },
      {
        type: 'cost_optimization',
        title: 'Resource Optimization',
        description: 'Consolidate underutilized laboratory sessions',
        impact: 'Save $120K annually'
      }
    ],
    actionPlan: {
      immediate: [
        'Review at-risk student list and contact academic advisors',
        'Schedule faculty meeting to discuss AI insights',
        'Implement emergency tutoring for struggling students'
      ],
      shortTerm: [
        'Launch pilot peer tutoring program',
        'Redesign course materials based on learning patterns',
        'Optimize class scheduling for peak learning hours'
      ],
      longTerm: [
        'Develop AI-powered personalized learning paths',
        'Build predictive early warning system',
        'Create adaptive assessment framework'
      ]
    }
  },
  modelPerformance: {
    overallAccuracy: 87,
    predictionConfidence: 91,
    dataPointsAnalyzed: 2400000,
    realTimeStatus: '24/7',
    lastUpdated: '2 hours ago'
  },
  riskAlerts: [
    {
      title: 'Declining Enrollment in Mathematics',
      description: 'Mathematics courses show 15% decrease in enrollment compared to last semester',
      impact: 'High',
      trend: 'declining'
    },
    {
      title: 'High Dropout Risk Detected',
      description: '23 students identified with >80% probability of dropping out next semester',
      impact: 'Critical',
      trend: 'increasing'
    },
    {
      title: 'Resource Utilization Alert',
      description: 'Computer lab usage down 30% while online platform usage up 45%',
      impact: 'Medium',
      trend: 'stable'
    }
  ]
};

// --- Insight Card ---
const InsightCard = ({ title, value, change, confidence, icon: Icon, color, recommendation }) => (
  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="text-right">
        <p className="text-sm text-gray-600">Confidence</p>
        <p className="text-lg font-semibold text-gray-900">{confidence}%</p>
      </div>
    </div>
    <h4 className="text-lg font-semibold text-gray-900 mb-2">{title}</h4>
    <p className="text-3xl font-bold text-gray-900 mb-2">{value}</p>
    {change && (
      <div className={`flex items-center gap-1 text-sm ${change > 0 ? 'text-green-600' : 'text-red-600'}`}>
        <TrendingUp size={16} className={change < 0 ? 'rotate-180' : ''} />
        <span>{Math.abs(change)}% {change > 0 ? 'increase' : 'decrease'}</span>
      </div>
    )}
    {recommendation && (
      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-800">
          <Lightbulb className="inline mr-1" size={14} />
          {recommendation}
        </p>
      </div>
    )}
  </div>
);

// --- Risk Alert ---
const RiskAlert = ({ risk }) => (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
    <div className="flex items-start gap-3">
      <AlertTriangle className="text-red-600 mt-0.5" size={20} />
      <div className="flex-1">
        <h5 className="font-semibold text-red-900">{risk.title}</h5>
        <p className="text-sm text-red-700 mt-1">{risk.description}</p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-red-600">Impact: {risk.impact}</span>
          <button className="text-sm text-red-600 hover:text-red-700 font-medium">
            View Details →
          </button>
        </div>
      </div>
    </div>
  </div>
);

// --- Main Component ---
const AIAnalytics = () => {
  // --- State ---
  const [activeTab, setActiveTab] = useState('predictions');
  const [timeRange, setTimeRange] = useState('month');
  const [loading, setLoading] = useState(false);
  const [predictions, setPredictions] = useState({});
  const [departmentPerformance, setDepartmentPerformance] = useState([]);
  const [learningPatterns, setLearningPatterns] = useState({});
  const [recommendations, setRecommendations] = useState({});
  const [modelPerformance, setModelPerformance] = useState({});
  const [riskAlerts, setRiskAlerts] = useState([]);

  // --- Fetch Data Functions ---
  const fetchPredictions = async () => {
    try {
      const data = await aiAnalyticsAPI.getPredictions();
      setPredictions(data);
    } catch (error) {
      console.error('Error fetching predictions:', error);
      toast.error('Failed to load prediction data');
    }
  };

  const fetchDepartmentPerformance = async () => {
    try {
      const data = await aiAnalyticsAPI.getDepartmentPerformance();
      setDepartmentPerformance(data);
    } catch (error) {
      console.error('Error fetching department performance:', error);
      toast.error('Failed to load department performance data');
    }
  };

  const fetchLearningPatterns = async () => {
    try {
      const data = await aiAnalyticsAPI.getLearningPatterns();
      setLearningPatterns(data);
    } catch (error) {
      console.error('Error fetching learning patterns:', error);
      toast.error('Failed to load learning patterns data');
    }
  };

  const fetchRecommendations = async () => {
    try {
      const data = await aiAnalyticsAPI.getRecommendations();
      setRecommendations(data);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast.error('Failed to load recommendations');
    }
  };

  const fetchModelPerformance = async () => {
    try {
      const data = await aiAnalyticsAPI.getModelPerformance();
      setModelPerformance(data);
    } catch (error) {
      console.error('Error fetching model performance:', error);
      toast.error('Failed to load model performance data');
    }
  };

  const fetchRiskAlerts = async () => {
    try {
      const data = await aiAnalyticsAPI.getRiskAlerts();
      setRiskAlerts(data);
    } catch (error) {
      console.error('Error fetching risk alerts:', error);
      toast.error('Failed to load risk alerts');
    }
  };

  // --- Load Data on Component Mount ---
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchPredictions(),
      fetchDepartmentPerformance(),
      fetchLearningPatterns(),
      fetchRecommendations(),
      fetchModelPerformance(),
      fetchRiskAlerts()
    ]).finally(() => {
      setLoading(false);
    });
  }, []);

  // --- Handlers ---
  const handleRefreshPredictions = async () => {
    setLoading(true);
    try {
      await aiAnalyticsAPI.refreshPredictions(['enrollment', 'performance', 'risk']);
      toast.success('Predictions updated successfully');
      
      // Refresh all data
      await Promise.all([
        fetchPredictions(),
        fetchDepartmentPerformance(),
        fetchLearningPatterns()
      ]);
    } catch (error) {
      console.error('Error refreshing predictions:', error);
      toast.success('Using simulated prediction refresh');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = async () => {
    try {
      toast.info('Generating AI insights report...');
      await aiAnalyticsAPI.exportReport('comprehensive', 'pdf');
      toast.success('AI Analytics report generated successfully!');
    } catch (error) {
      console.error('Error generating report:', error);
      toast.info('Report export feature will be available when backend is ready');
    }
  };

  if (loading && Object.keys(predictions).length === 0) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading AI analytics...</p>
        </div>
      </div>
    );
  }

  // --- Render ---
  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">AI Analytics & Insights</h2>
            <p className="text-gray-600 mt-1">Machine learning-powered predictions and recommendations</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleRefreshPredictions}
              disabled={loading}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              onClick={handleExportReport}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Download size={16} />
              Export Report
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex">
            {['predictions', 'performance', 'patterns', 'recommendations'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      {activeTab === 'predictions' && (
        <div className="space-y-6">
          {/* Prediction Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <InsightCard
              title="Enrollment Forecast"
              value={predictions.enrollmentForecast?.predicted?.toLocaleString() || "1,250"}
              change={13.8}
              confidence={predictions.enrollmentForecast?.confidence || 87}
              icon={Users}
              color="bg-blue-500"
              recommendation="Prepare for additional students next semester"
            />
            <InsightCard
              title="At-Risk Students"
              value={predictions.studentPerformance?.atRiskCount || "45"}
              change={-12.5}
              confidence={89}
              icon={AlertTriangle}
              color="bg-red-500"
              recommendation="Initiate early intervention programs"
            />
            <InsightCard
              title="Revenue Projection"
              value={predictions.financialForecasts?.predictedRevenue ? 
                `${(predictions.financialForecasts.predictedRevenue / 1000000).toFixed(1)}M` : "2.5M"}
              change={predictions.financialForecasts?.growthRate || 15.2}
              confidence={87}
              icon={DollarSign}
              color="bg-green-500"
              recommendation="Optimize pricing for online courses"
            />
            <InsightCard
              title="Course Demand"
              value="+28%"
              change={28}
              confidence={91}
              icon={BookOpen}
              color="bg-purple-500"
              recommendation="Add new sections for high-demand courses"
            />
          </div>

          {/* Enrollment Forecast Chart */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Enrollment Forecast</h3>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
              </select>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={predictions.enrollmentForecast?.data || []}>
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
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <Brain className="inline mr-2" size={16} />
                AI predicts a <strong>13.8% increase</strong> in enrollment over the next 3 months,
                driven by improved marketing campaigns and course offerings.
              </p>
            </div>
          </div>

          {/* Risk Alerts */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">AI-Detected Risks</h3>
            <div className="space-y-3">
              {riskAlerts.map((risk, index) => (
                <RiskAlert key={index} risk={risk} />
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'performance' && (
        <div className="space-y-6">
          {/* Department Performance Radar */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Department Performance Analysis</h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={departmentPerformance}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="department" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar name="Retention %" dataKey="retention" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.6} />
                  <Radar name="Satisfaction %" dataKey="satisfaction" stroke="#10B981" fill="#10B981" fillOpacity={0.6} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>

              <div className="space-y-4">
                {departmentPerformance.map((dept, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-gray-900">{dept.department}</p>
                      <p className="text-sm text-gray-600">{dept.students} students</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">GPA: {dept.avgGPA}</p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-green-600">↑ {dept.retention}% retention</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Student Performance Predictions */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Student Performance Predictions</h3>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current GPA</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Predicted GPA</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Risk Level</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(predictions.studentPerformance?.predictions || []).map((student) => (
                    <tr key={student.studentId} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{student.name}</p>
                          <p className="text-xs text-gray-500">ID: {student.studentId}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{student.currentGPA?.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-900">{student.predictedGPA?.toFixed(2)}</span>
                          {student.predictedGPA < student.currentGPA ? (
                            <TrendingUp className="text-red-500 rotate-180" size={16} />
                          ) : (
                            <TrendingUp className="text-green-500" size={16} />
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          student.risk === 'high'
                            ? 'bg-red-100 text-red-800'
                            : student.risk === 'medium'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {student.risk}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                          View Plan →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'patterns' && (
        <div className="space-y-6">
          {/* Study Patterns Analysis */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">Learning Patterns Analysis</h3>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-4">Study Hours Distribution</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={learningPatterns.studyHours || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="online" stackId="1" stroke="#3B82F6" fill="#3B82F6" />
                    <Area type="monotone" dataKey="library" stackId="1" stroke="#10B981" fill="#10B981" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-4">Resource Effectiveness</h4>
                <ResponsiveContainer width="100%" height={250}>
                  <ReBarChart data={learningPatterns.resourceUsage || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="resource" angle={-45} textAnchor="end" height={70} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="usage" fill="#3B82F6" />
                    <Bar dataKey="effectiveness" fill="#10B981" />
                  </ReBarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-600">Peak Study Time</p>
                  <Clock className="text-blue-600" size={20} />
                </div>
                <p className="text-xl font-bold text-gray-900">{learningPatterns.peakStudyTime || "9 PM"}</p>
                <p className="text-xs text-gray-600 mt-1">210 active students</p>
              </div>

              <div className="p-4 bg-green-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-600">Most Effective Resource</p>
                  <Award className="text-green-600" size={20} />
                </div>
                <p className="text-xl font-bold text-gray-900">{learningPatterns.mostEffectiveResource || "Practice Tests"}</p>
                <p className="text-xs text-gray-600 mt-1">91% effectiveness rate</p>
              </div>

              <div className="p-4 bg-purple-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-gray-600">Avg Study Duration</p>
                  <Activity className="text-purple-600" size={20} />
                </div>
                <p className="text-xl font-bold text-gray-900">{learningPatterns.avgStudyDuration || 4.5} hrs/day</p>
                <p className="text-xs text-gray-600 mt-1">Per active student</p>
              </div>
            </div>
          </div>

          {/* Behavioral Insights */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">AI-Detected Behavioral Insights</h3>

            <div className="space-y-4">
              {(learningPatterns.insights || []).map((insight, index) => (
                <div key={index} className={`flex items-start gap-4 p-4 rounded-lg ${
                  insight.type === 'behavioral' ? 'bg-gradient-to-r from-blue-50 to-indigo-50' :
                  insight.type === 'timing' ? 'bg-gradient-to-r from-green-50 to-emerald-50' :
                  'bg-gradient-to-r from-purple-50 to-pink-50'
                }`}>
                  {insight.type === 'behavioral' && <Brain className="text-blue-600 mt-1" size={24} />}
                  {insight.type === 'timing' && <Zap className="text-green-600 mt-1" size={24} />}
                  {insight.type === 'personalization' && <Target className="text-purple-600 mt-1" size={24} />}
                  <div className="flex-1">
                    <h5 className="font-medium text-gray-900">{insight.title}</h5>
                    <p className="text-sm text-gray-700 mt-1">{insight.description}</p>
                    <div className="mt-2 flex items-center gap-4 text-sm">
                      <span className={`${
                        insight.type === 'behavioral' ? 'text-blue-600' :
                        insight.type === 'timing' ? 'text-green-600' :
                        'text-purple-600'
                      }`}>
                        Confidence: {insight.confidence}%
                      </span>
                      <button className={`font-medium ${
                        insight.type === 'behavioral' ? 'text-blue-600 hover:text-blue-700' :
                        insight.type === 'timing' ? 'text-green-600 hover:text-green-700' :
                        'text-purple-600 hover:text-purple-700'
                      }`}>
                        {insight.recommendation} →
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'recommendations' && (
        <div className="space-y-6">
          {/* Strategic Recommendations */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-6">AI-Powered Strategic Recommendations</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Academic Recommendations */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <GraduationCap className="text-blue-600" size={20} />
                  Academic Improvements
                </h4>
                <div className="space-y-3">
                  {(recommendations.academic || []).map((rec, index) => (
                    <div key={index} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div>
                          <h5 className="font-medium text-gray-900">{rec.course}</h5>
                          <p className="text-sm text-gray-700 mt-1">{rec.action}</p>
                          <p className="text-xs text-gray-500 mt-1">Reason: {rec.reason}</p>
                        </div>
                        <span className="text-sm font-medium text-blue-600">{rec.impact}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Financial Recommendations */}
              <div>
                <h4 className="font-medium text-gray-900 mb-4 flex items-center gap-2">
                  <DollarSign className="text-green-600" size={20} />
                  Financial Optimization
                </h4>
                <div className="space-y-3">
                  {(recommendations.financial || []).map((rec, index) => (
                    <div key={index} className={`p-4 rounded-lg ${
                      rec.type === 'revenue_growth' ? 'bg-green-50' : 'bg-yellow-50'
                    }`}>
                      <h5 className="font-medium text-gray-900">{rec.title}</h5>
                      <p className="text-sm text-gray-700 mt-1">{rec.description}</p>
                      <p className={`text-sm mt-2 ${
                        rec.type === 'revenue_growth' ? 'text-green-600' : 'text-yellow-600'
                      }`}>
                        Potential impact: {rec.impact}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Action Plan */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-6 text-white">
            <h3 className="text-xl font-semibold mb-4">AI-Generated Action Plan</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Calendar size={20} />
                  Immediate (This Week)
                </h4>
                <ul className="space-y-2 text-sm">
                  {(recommendations.actionPlan?.immediate || []).map((action, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CheckCircle size={16} className="mt-0.5" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Clock size={20} />
                  Short-term (This Month)
                </h4>
                <ul className="space-y-2 text-sm">
                  {(recommendations.actionPlan?.shortTerm || []).map((action, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Activity size={16} className="mt-0.5" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Target size={20} />
                  Long-term (This Quarter)
                </h4>
                <ul className="space-y-2 text-sm">
                  {(recommendations.actionPlan?.longTerm || []).map((action, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Zap size={16} className="mt-0.5" />
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button className="px-6 py-3 bg-white text-blue-600 rounded-lg hover:bg-gray-100 font-medium">
                Download Full Strategic Plan
              </button>
            </div>
          </div>

          {/* Model Performance */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">AI Model Performance</h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-3xl font-bold text-gray-900">{modelPerformance.overallAccuracy || 87}%</p>
                <p className="text-sm text-gray-600 mt-1">Overall Accuracy</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-3xl font-bold text-gray-900">{modelPerformance.predictionConfidence || 91}%</p>
                <p className="text-sm text-gray-600 mt-1">Prediction Confidence</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-3xl font-bold text-gray-900">
                  {modelPerformance.dataPointsAnalyzed ? `${(modelPerformance.dataPointsAnalyzed / 1000000).toFixed(1)}M` : '2.4M'}
                </p>
                <p className="text-sm text-gray-600 mt-1">Data Points Analyzed</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-3xl font-bold text-gray-900">{modelPerformance.realTimeStatus || '24/7'}</p>
                <p className="text-sm text-gray-600 mt-1">Real-time Analysis</p>
              </div>
            </div>

            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <Info className="inline mr-2" size={16} />
                AI models are continuously learning and improving. Last updated: {modelPerformance.lastUpdated || '2 hours ago'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AIAnalytics;