import React, { useState, useEffect } from 'react';
import { 
  FileText, Download, Calendar, Filter, TrendingUp, 
  DollarSign, Users, PieChart, BarChart3, RefreshCw
} from 'lucide-react';
import { financeAPI } from '../../api/payments.api';

const FinancialReports = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [reportFilters, setReportFilters] = useState({
    type: 'revenue',
    period: 'monthly',
    date_from: '',
    date_to: '',
    department: '',
    payment_method: ''
  });
  const [financialSummary, setFinancialSummary] = useState({
    totalRevenue: 0,
    totalExpenses: 0,
    netIncome: 0,
    pendingPayments: 0,
    collectionRate: 0
  });

  useEffect(() => {
    fetchReports();
    fetchFinancialSummary();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const data = await financeAPI.getReportHistory();
      setReports(data);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFinancialSummary = async () => {
    try {
      const data = await financeAPI.getFinancialSummary(reportFilters);
      setFinancialSummary(data);
    } catch (error) {
      console.error('Error fetching financial summary:', error);
    }
  };

  const handleGenerateReport = async () => {
    try {
      setGenerateLoading(true);
      await financeAPI.generateReport(reportFilters.type, reportFilters);
      fetchReports();
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGenerateLoading(false);
    }
  };

  const handleDownloadReport = async (reportId, filename) => {
    try {
      const blob = await financeAPI.downloadReport(reportId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading report:', error);
    }
  };

  const reportTypes = [
    { value: 'revenue', label: 'Revenue Report', icon: DollarSign },
    { value: 'payment_analysis', label: 'Payment Analysis', icon: BarChart3 },
    { value: 'student_financial', label: 'Student Financial Status', icon: Users },
    { value: 'collection_report', label: 'Collection Report', icon: TrendingUp },
    { value: 'scholarship_report', label: 'Scholarship Report', icon: PieChart },
    { value: 'outstanding_balance', label: 'Outstanding Balances', icon: FileText }
  ];

  const quickReportCards = [
    {
      title: 'Total Revenue',
      value: `${Number(financialSummary?.pendingPayments || 0).toLocaleString()} FCFA`,
      change: '+12.5%',
      icon: DollarSign,
      color: 'green'
    },
    {
      title: 'Pending Payments',
      value: `${Number(financialSummary?.pendingPayments || 0).toLocaleString()} FCFA`,
      change: '-5.2%',
      icon: TrendingUp,
      color: 'yellow'
    },
    {
      title: 'Collection Rate',
      value: `${financialSummary.collectionRate}%`,
      change: '+2.1%',
      icon: PieChart,
      color: 'blue'
    },
    {
      title: 'Net Income',
      value: `${Number(financialSummary?.netIncome || 0).toLocaleString()} FCFA`,
      change: '+8.3%',
      icon: BarChart3,
      color: 'purple'
    }
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Financial Reports</h1>
          <p className="text-gray-600">Generate and manage financial reports and analytics</p>
        </div>
        
        <button
          onClick={fetchFinancialSummary}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          <RefreshCw size={16} />
          Refresh Data
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickReportCards.map((card, index) => (
          <div key={index} className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                <p className="text-sm text-green-600">{card.change} from last period</p>
              </div>
              <div className={`p-3 rounded-lg bg-${card.color}-100`}>
                <card.icon className={`h-6 w-6 text-${card.color}-600`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Report Generation */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Generate New Report</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
            <select
              value={reportFilters.type}
              onChange={(e) => setReportFilters(prev => ({ ...prev, type: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              {reportTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Period</label>
            <select
              value={reportFilters.period}
              onChange={(e) => setReportFilters(prev => ({ ...prev, period: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
            <input
              type="date"
              value={reportFilters.date_from}
              onChange={(e) => setReportFilters(prev => ({ ...prev, date_from: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
            <input
              type="date"
              value={reportFilters.date_to}
              onChange={(e) => setReportFilters(prev => ({ ...prev, date_to: e.target.value }))}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>
        
        <button
          onClick={handleGenerateReport}
          disabled={generateLoading}
          className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
        >
          {generateLoading ? (
            <RefreshCw size={16} className="animate-spin" />
          ) : (
            <FileText size={16} />
          )}
          Generate Report
        </button>
      </div>

      {/* Quick Report Templates */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Report Templates</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reportTypes.map((type, index) => (
            <div
              key={index}
              onClick={() => setReportFilters(prev => ({ ...prev, type: type.value }))}
              className="border border-gray-200 rounded-lg p-4 hover:border-green-500 hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <type.icon className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">{type.label}</h4>
                  <p className="text-sm text-gray-600">Click to select</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Report History */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Report History</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Report Name</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Type</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Period</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Generated</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Status</th>
                <th className="px-6 py-3 text-left text-sm font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {reports.map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-gray-400" />
                      <span className="font-medium text-gray-900">{report.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {reportTypes.find(t => t.value === report.type)?.label || report.type}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {report.date_from} to {report.date_to}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(report.generated_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      report.status === 'completed' 
                        ? 'bg-green-100 text-green-800'
                        : report.status === 'processing'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {report.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {report.status === 'completed' && (
                      <button
                        onClick={() => handleDownloadReport(report.id, report.filename)}
                        className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm"
                      >
                        <Download size={16} />
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {reports.length === 0 && (
          <div className="text-center py-12">
            <FileText size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Reports Generated</h3>
            <p className="text-gray-600">Generate your first financial report using the form above.</p>
          </div>
        )}
      </div>

      {/* Analytics Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Revenue Trend</h3>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded">
            <div className="text-center text-gray-500">
              <TrendingUp size={48} className="mx-auto mb-2" />
              <p>Revenue trend chart</p>
              <p className="text-sm">Chart integration needed</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Distribution</h3>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded">
            <div className="text-center text-gray-500">
              <PieChart size={48} className="mx-auto mb-2" />
              <p>Payment distribution chart</p>
              <p className="text-sm">Chart integration needed</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinancialReports;