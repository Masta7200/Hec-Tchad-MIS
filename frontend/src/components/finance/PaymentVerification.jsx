import React, { useState, useEffect } from 'react';
import { 
  Search, CheckCircle, XCircle, Upload, Download, 
  Eye, Clock, AlertTriangle, FileText, User
} from 'lucide-react';
import { financeAPI } from '../../api/payments.api';

const PaymentVerification = () => {
  const [pendingPayments, setPendingPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayments, setSelectedPayments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [verificationNote, setVerificationNote] = useState('');
  const [bulkAction, setBulkAction] = useState('');

  useEffect(() => {
    fetchPendingPayments();
  }, []);

  const fetchPendingPayments = async () => {
    try {
      setLoading(true);
      const data = await financeAPI.getPendingPayments({ search: searchTerm });
      setPendingPayments(data);
    } catch (error) {
      console.error('Error fetching pending payments:', error);
      // Set dummy data for testing
      setPendingPayments([
        {
          id: 1,
          student_name: 'John Doe',
          student_id: 'STU001',
          amount: 500000,
          payment_type: 'Tuition Fee',
          payment_method: 'MTN Mobile Money',
          priority: 'high',
          submitted_at: '2024-01-15T10:30:00Z',
          proof_document: 'receipt.pdf'
        },
        {
          id: 2,
          student_name: 'Jane Smith',
          student_id: 'STU002',
          amount: 250000,
          payment_type: 'Registration Fee',
          payment_method: 'Bank Transfer',
          priority: 'medium',
          submitted_at: '2024-01-15T14:20:00Z',
          proof_document: 'bank_slip.jpg'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    // Debounce search
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      fetchPendingPayments();
    }, 500);
  };

  const handleSelectPayment = (paymentId) => {
    setSelectedPayments(prev => 
      prev.includes(paymentId)
        ? prev.filter(id => id !== paymentId)
        : [...prev, paymentId]
    );
  };

  const handleSelectAll = () => {
    if (selectedPayments.length === pendingPayments.length) {
      setSelectedPayments([]);
    } else {
      setSelectedPayments(pendingPayments.map(p => p.id));
    }
  };

  const handleVerifyPayment = async (paymentId, status, note = '') => {
    try {
      if (status === 'verified') {
        await financeAPI.verifyPayment(paymentId, { 
          verification_status: 'verified',
          admin_notes: note 
        });
      } else {
        await financeAPI.rejectPayment(paymentId, { 
          verification_status: 'rejected',
          admin_notes: note 
        });
      }
      fetchPendingPayments();
      setShowDetailsModal(false);
      setVerificationNote('');
    } catch (error) {
      console.error('Error verifying payment:', error);
    }
  };

  const handleBulkVerification = async () => {
    if (selectedPayments.length === 0 || !bulkAction) return;
    
    try {
      if (bulkAction === 'verify') {
        await financeAPI.bulkVerifyPayments(selectedPayments, { 
          verification_status: 'verified',
          admin_notes: verificationNote 
        });
      } else {
        // Bulk reject
        for (const paymentId of selectedPayments) {
          await financeAPI.rejectPayment(paymentId, { 
            verification_status: 'rejected',
            admin_notes: verificationNote 
          });
        }
      }
      setSelectedPayments([]);
      setBulkAction('');
      setVerificationNote('');
      fetchPendingPayments();
    } catch (error) {
      console.error('Error performing bulk action:', error);
    }
  };

  const handleViewPaymentDetails = async (paymentId) => {
    try {
      const payment = await financeAPI.getPaymentDetails(paymentId);
      setSelectedPayment(payment);
      setShowDetailsModal(true);
    } catch (error) {
      console.error('Error fetching payment details:', error);
      // Set dummy data for testing
      setSelectedPayment({
        id: paymentId,
        student_name: 'John Doe',
        student_id: 'STU001',
        amount: 500000,
        payment_type: 'Tuition Fee',
        payment_method: 'MTN Mobile Money',
        transaction_reference: 'TXN20240115001',
        submitted_at: '2024-01-15T10:30:00Z',
        priority: 'high',
        proof_documents: [
          {
            name: 'payment_receipt.pdf',
            uploaded_at: '2024-01-15T10:30:00Z'
          }
        ]
      });
      setShowDetailsModal(true);
    }
  };

  const getPriorityBadge = (priority) => {
    const config = {
      'high': { bg: 'bg-red-100', text: 'text-red-800' },
      'medium': { bg: 'bg-yellow-100', text: 'text-yellow-800' },
      'low': { bg: 'bg-green-100', text: 'text-green-800' }
    };
    
    const { bg, text } = config[priority] || config['medium'];
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${bg} ${text}`}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </span>
    );
  };

  const downloadProofDocument = async (paymentId, filename) => {
    try {
      // This would download the proof document
      console.log('Downloading:', filename);
      // For demo purposes
      alert(`Downloading ${filename}`);
    } catch (error) {
      console.error('Error downloading proof document:', error);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Verification</h1>
          <p className="text-gray-600">Review and verify pending payment submissions</p>
        </div>
        
        <div className="flex items-center gap-2">
          <div className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
            {pendingPayments.length} pending verification
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by student name, transaction ID, or amount..."
                value={searchTerm}
                onChange={handleSearch}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedPayments.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <span className="text-blue-800 font-medium">
              {selectedPayments.length} payments selected
            </span>
            <div className="flex items-center gap-2">
              <select
                value={bulkAction}
                onChange={(e) => setBulkAction(e.target.value)}
                className="px-3 py-1 border rounded text-sm"
              >
                <option value="">Select Action</option>
                <option value="verify">Verify All</option>
                <option value="reject">Reject All</option>
              </select>
              <input
                type="text"
                placeholder="Add note..."
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                className="px-3 py-1 border rounded text-sm w-48"
              />
              <button
                onClick={handleBulkVerification}
                disabled={!bulkAction}
                className="px-4 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payments List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectedPayments.length === pendingPayments.length && pendingPayments.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                  />
                </th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Student</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Amount</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Method</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Priority</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Submitted</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {pendingPayments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedPayments.includes(payment.id)}
                      onChange={() => handleSelectPayment(payment.id)}
                      className="rounded border-gray-300 text-green-600 focus:ring-green-500"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                        <User size={16} className="text-gray-600" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{payment.student_name}</div>
                        <div className="text-sm text-gray-500">{payment.student_id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-gray-900">
                      {payment.amount.toLocaleString()} RWF
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {payment.payment_type}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {payment.payment_method}
                  </td>
                  <td className="px-4 py-3">
                    {getPriorityBadge(payment.priority)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    <div>{new Date(payment.submitted_at).toLocaleDateString()}</div>
                    <div className="text-xs text-gray-400">
                      {new Date(payment.submitted_at).toLocaleTimeString()}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleViewPaymentDetails(payment.id)}
                        className="p-1 text-gray-600 hover:text-blue-600"
                        title="View Details"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleVerifyPayment(payment.id, 'verified')}
                        className="p-1 text-gray-600 hover:text-green-600"
                        title="Verify Payment"
                      >
                        <CheckCircle size={16} />
                      </button>
                      <button
                        onClick={() => handleVerifyPayment(payment.id, 'rejected')}
                        className="p-1 text-gray-600 hover:text-red-600"
                        title="Reject Payment"
                      >
                        <XCircle size={16} />
                      </button>
                      {payment.proof_document && (
                        <button
                          onClick={() => downloadProofDocument(payment.id, payment.proof_document)}
                          className="p-1 text-gray-600 hover:text-purple-600"
                          title="Download Proof"
                        >
                          <Download size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pendingPayments.length === 0 && (
          <div className="text-center py-12">
            <Clock size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Pending Payments</h3>
            <p className="text-gray-600">All payments have been processed or no new submissions yet.</p>
          </div>
        )}
      </div>

      {/* Payment Details Modal */}
      {showDetailsModal && selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto m-4">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Payment Verification Details</h3>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Payment Information */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900">Payment Information</h4>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-gray-600">Student Name</label>
                      <p className="text-gray-900">{selectedPayment.student_name}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Student ID</label>
                      <p className="text-gray-900">{selectedPayment.student_id}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Amount</label>
                      <p className="text-gray-900 font-semibold text-lg">
                        {selectedPayment.amount.toLocaleString()} RWF
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Payment Type</label>
                      <p className="text-gray-900">{selectedPayment.payment_type}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Payment Method</label>
                      <p className="text-gray-900">{selectedPayment.payment_method}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Submitted Date</label>
                      <p className="text-gray-900">
                        {new Date(selectedPayment.submitted_at).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-600">Priority</label>
                      <div className="mt-1">{getPriorityBadge(selectedPayment.priority)}</div>
                    </div>
                  </div>

                  {selectedPayment.notes && (
                    <div>
                      <label className="text-sm font-medium text-gray-600">Student Notes</label>
                      <p className="text-gray-900 bg-gray-50 p-3 rounded">{selectedPayment.notes}</p>
                    </div>
                  )}
                </div>

                {/* Proof Documents */}
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900">Proof Documents</h4>
                  
                  {selectedPayment.proof_documents && selectedPayment.proof_documents.length > 0 ? (
                    <div className="space-y-3">
                      {selectedPayment.proof_documents.map((doc, index) => (
                        <div key={index} className="border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <FileText size={16} className="text-gray-600" />
                              <span className="text-sm font-medium text-gray-900">{doc.name}</span>
                            </div>
                            <button
                              onClick={() => downloadProofDocument(selectedPayment.id, doc.name)}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              Download
                            </button>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Uploaded: {new Date(doc.uploaded_at).toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <FileText size={32} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-gray-600">No proof documents uploaded</p>
                    </div>
                  )}

                  {/* Upload Additional Documents */}
                  <div className="border-t pt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload Additional Documents
                    </label>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </div>
              </div>

              {/* Verification Actions */}
              <div className="mt-8 border-t pt-6">
                <h4 className="font-semibold text-gray-900 mb-4">Verification Decision</h4>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Verification Notes
                    </label>
                    <textarea
                      value={verificationNote}
                      onChange={(e) => setVerificationNote(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      placeholder="Add notes about your verification decision..."
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleVerifyPayment(selectedPayment.id, 'verified', verificationNote)}
                      className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      <CheckCircle size={16} />
                      Verify Payment
                    </button>
                    <button
                      onClick={() => handleVerifyPayment(selectedPayment.id, 'rejected', verificationNote)}
                      className="flex items-center gap-2 px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      <XCircle size={16} />
                      Reject Payment
                    </button>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentVerification;