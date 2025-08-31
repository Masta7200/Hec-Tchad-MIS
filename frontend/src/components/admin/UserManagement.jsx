import React, { useState, useEffect } from 'react';
import {
  Search, Filter, Download, Plus, Edit2, Trash2, Upload,
  Mail, Phone, Calendar, MapPin, MoreVertical, Eye,
  Check, X, AlertCircle, UserPlus, UserCheck, Users,
  FileText, Send, Lock, Shield, ChevronDown
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { adminAPI } from '../../api/admin.api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable'; // Explicitly import autoTable
import logo from '../../assets/hec_tchad_logo.png'; // Adjust path as necessary

// Validation schema
const userSchema = yup.object({
  firstName: yup.string().required('First name is required'),
  lastName: yup.string().required('Last name is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  role: yup.string().required('Role is required'),
  phoneNumber: yup.string(),
  address: yup.string(),
  dateOfBirth: yup.date().nullable(),
  department: yup.string().when('role', {
    is: (val) => val === 'PROFESSOR' || val === 'STUDENT',
    then: (schema) => schema.required('Department is required'),
    otherwise: (schema) => schema
  })
});

// CSV Export Function
const exportToCSV = (users, filename = 'users_export') => {
  const headers = [
    'ID',
    'First Name',
    'Last Name',
    'Email',
    'Role',
    'Department',
    'Phone Number',
    'Status',
    'Verified',
    'Date Joined',
    'Last Login'
  ];

  const csvData = users.map(user => [
    user.id || user.user_id,
    user.first_name || '',
    user.last_name || '',
    user.email || '',
    user.role || '',
    user.department || '',
    user.phone_number || '',
    user.is_active ? 'Active' : 'Inactive',
    user.is_verified ? 'Yes' : 'No',
    user.date_joined ? new Date(user.date_joined).toLocaleDateString() : '',
    user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'
  ]);

  const csvContent = [headers, ...csvData]
    .map(row => row.map(field => `"${String(field).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

// Excel Export Function
const exportToExcel = (users, filename = 'users_export') => {
  if (typeof XLSX === 'undefined') {
    toast.error('Excel export requires XLSX library. Using CSV export instead.');
    exportToCSV(users, filename);
    return;
  }

  const excelData = users.map(user => ({
    'ID': user.id || user.user_id,
    'First Name': user.first_name || '',
    'Last Name': user.last_name || '',
    'Email': user.email || '',
    'Role': user.role || '',
    'Department': user.department || '',
    'Phone Number': user.phone_number || '',
    'Status': user.is_active ? 'Active' : 'Inactive',
    'Verified': user.is_verified ? 'Yes' : 'No',
    'Date Joined': user.date_joined ? new Date(user.date_joined).toLocaleDateString() : '',
    'Last Login': user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never',
    'GPA': user.gpa || (user.role === 'STUDENT' ? 'N/A' : ''),
    'Credits Earned': user.credits_earned || (user.role === 'STUDENT' ? 0 : ''),
    'Courses Teaching': user.courses_teaching || (user.role === 'PROFESSOR' ? 0 : '')
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(excelData);
  
  const colWidths = Object.keys(excelData[0] || {}).map(key => ({
    wch: Math.max(key.length, 15)
  }));
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, 'Users');
  XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
};

// JSON Export Function
const exportToJSON = (users, filename = 'users_export') => {
  const cleanedData = users.map(user => ({
    id: user.id || user.user_id,
    firstName: user.first_name,
    lastName: user.last_name,
    email: user.email,
    role: user.role,
    department: user.department,
    phoneNumber: user.phone_number,
    isActive: user.is_active,
    isVerified: user.is_verified,
    dateJoined: user.date_joined,
    lastLogin: user.last_login,
    ...(user.role === 'STUDENT' && {
      gpa: user.gpa,
      creditsEarned: user.credits_earned
    }),
    ...(user.role === 'PROFESSOR' && {
      coursesTeaching: user.courses_teaching
    })
  }));

  const jsonContent = JSON.stringify(cleanedData, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};

// PDF Export Function
const exportToPDF = (users, filename = 'users_export', loggedInUser = {}) => {
  try {
    const doc = new jsPDF();

    // Add logo (top left, width 30, height auto)
    const img = new window.Image();
    img.src = logo;
    img.onload = () => {
      doc.addImage(img, 'PNG', 14, 8, 30, 12);

      // Title below logo
      doc.setFontSize(26);
      doc.text('User Management Report', 50, 20);

      // Generated date
      const generatedDate = new Date().toLocaleString();
      doc.setFontSize(10);
      doc.text(`Generated: ${generatedDate}`, 14, 28);

      // Table
      doc.autoTable({
        startY: 38,
        head: [['ID', 'First Name', 'Last Name', 'Email', 'Role', 'Department', 'Phone Number', 'Status',  'Date Joined']],
        body: users.map(user => [
          user.id || user.user_id,
          user.first_name || '',
          user.last_name || '',
          user.email || '',
          user.role || '',
          user.department || '',
          user.phone_number || '',
          user.is_active ? 'Active' : 'Inactive',
          user.date_joined ? new Date(user.date_joined).toLocaleDateString() : '',
        ]),
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        margin: { top: 38 }
      });

      // Add "Generated by" at the bottom
      const pageHeight = doc.internal.pageSize.getHeight();
      doc.setFontSize(10);
      doc.text(
        `Generated by: ${loggedInUser.fullName || loggedInUser.first_name || 'Moustapha Abakar Mahamat'}`,
        14,
        pageHeight - 10
      );

      doc.save(`${filename}_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success(`Exported ${users.length} users to PDF`);
    };
  } catch (error) {
    console.error('PDF export failed:', error);
    toast.error('Failed to export PDF: AutoTable plugin not available. Falling back to basic PDF.');
    
    // Fallback to basic PDF without table
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('User Management Report', 14, 20);
    doc.setFontSize(12);
    doc.text('Error: Unable to generate table due to missing plugin.', 14, 30);
    doc.text('Please ensure jspdf-autotable is correctly installed.', 14, 40);
    doc.save(`${filename}_error_${new Date().toISOString().split('T')[0]}.pdf`);
  }
};

// Main export handler
const handleExport = (users, selectedUsers, filteredUsers) => (format = 'csv', selectedOnly = false) => {
  const dataToExport = selectedOnly && selectedUsers.length > 0 
    ? users.filter(user => selectedUsers.includes(user.id || user.user_id))
    : filteredUsers.length > 0 ? filteredUsers : users;

  if (dataToExport.length === 0) {
    toast.warning('No data to export');
    return;
  }

  const baseFilename = selectedOnly ? 'selected_users' : 'all_users';
  
  try {
    switch (format) {
      case 'csv':
        exportToCSV(dataToExport, baseFilename);
        toast.success(`Exported ${dataToExport.length} users to CSV`);
        break;
      case 'excel':
        exportToExcel(dataToExport, baseFilename);
        toast.success(`Exported ${dataToExport.length} users to Excel`);
        break;
      case 'json':
        exportToJSON(dataToExport, baseFilename);
        toast.success(`Exported ${dataToExport.length} users to JSON`);
        break;
      case 'pdf':
        exportToPDF(dataToExport, baseFilename);
        break;
      default:
        exportToCSV(dataToExport, baseFilename);
        toast.success(`Exported ${dataToExport.length} users to CSV`);
    }
  } catch (error) {
    console.error('Export failed:', error);
    toast.error('Export failed: ' + error.message);
  }
};

// Export dropdown component
const ExportDropdown = ({ users, selectedUsers, filteredUsers }) => {
  const [showExportOptions, setShowExportOptions] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setShowExportOptions(!showExportOptions)}
        className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
      >
        <Download size={16} />
        Export
        <ChevronDown size={14} />
      </button>
      
      {showExportOptions && (
        <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10 border border-gray-200">
          <div className="px-4 py-2 text-xs text-gray-500 uppercase font-semibold">
            Export Current View ({filteredUsers.length} users)
          </div>
          <button
            onClick={() => {
              handleExport(users, selectedUsers, filteredUsers)('csv');
              setShowExportOptions(false);
            }}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
          >
            <FileText size={16} />
            Export as CSV
          </button>
          <button
            onClick={() => {
              handleExport(users, selectedUsers, filteredUsers)('excel');
              setShowExportOptions(false);
            }}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
          >
            <FileText size={16} />
            Export as Excel
          </button>
          <button
            onClick={() => {
              handleExport(users, selectedUsers, filteredUsers)('json');
              setShowExportOptions(false);
            }}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
          >
            <FileText size={16} />
            Export as JSON
          </button>
          <button
            onClick={() => {
              handleExport(users, selectedUsers, filteredUsers)('pdf');
              setShowExportOptions(false);
            }}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
          >
            <FileText size={16} />
            Export as PDF
          </button>
          
          {selectedUsers.length > 0 && (
            <>
              <hr className="my-2" />
              <div className="px-4 py-2 text-xs text-gray-500 uppercase font-semibold">
                Export Selected ({selectedUsers.length} users)
              </div>
              <button
                onClick={() => {
                  handleExport(users, selectedUsers, filteredUsers)('csv', true);
                  setShowExportOptions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
              >
                <Check size={16} />
                Export Selected as CSV
              </button>
              <button
                onClick={() => {
                  handleExport(users, selectedUsers, filteredUsers)('excel', true);
                  setShowExportOptions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
              >
                <Check size={16} />
                Export Selected as Excel
              </button>
              <button
                onClick={() => {
                  handleExport(users, selectedUsers, filteredUsers)('pdf', true);
                  setShowExportOptions(false);
                }}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
              >
                <Check size={16} />
                Export Selected as PDF
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // add, edit, view
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const departments = [
    'Computer Science',
    'Business Administration',
    'Engineering',
  ];

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(userSchema)
  });

  const watchRole = watch('role');

  // Fetch users using adminAPI
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      console.log('🔍 Fetching users using adminAPI...');
      const users = await adminAPI.getUsers();
      console.log('✅ Successfully fetched users:', users.length);
      if (users.length > 0) {
        console.log('📊 Sample user structure:', Object.keys(users[0]));
      }
      setUsers(users);
      setFilteredUsers(users);
      toast.success(`Loaded ${users.length} users from database`);
    } catch (error) {
      console.error('❌ Error fetching users:', error);
      if (error.response?.status === 401) {
        toast.error('Authentication failed. Please log in again.');
      } else if (error.response?.status === 403) {
        toast.error('Access denied. You need admin permissions to view users.');
      } else if (error.response?.status === 404) {
        toast.error('API endpoint not found. Check your backend configuration.');
      } else {
        toast.error(`Failed to fetch users: ${error.message}`);
      }
      setUsers([]);
      setFilteredUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter users
  useEffect(() => {
    let filtered = users;
    
    if (selectedRole !== 'all') {
      filtered = filtered.filter(user => user.role === selectedRole);
    }
    
    if (selectedDepartment !== 'all') {
      filtered = filtered.filter(user => user.department === selectedDepartment);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(user => 
        (user.first_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.last_name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (user.user_id || '').toString().includes(searchQuery)
      );
    }
    
    setFilteredUsers(filtered);
  }, [selectedRole, selectedDepartment, searchQuery, users]);

  const handleAddUser = () => {
    setModalMode('add');
    setSelectedUser(null);
    reset();
    setShowModal(true);
  };

  const handleEditUser = (user) => {
    setModalMode('edit');
    setSelectedUser(user);
    setValue('firstName', user.first_name);
    setValue('lastName', user.last_name);
    setValue('email', user.email);
    setValue('role', user.role);
    setValue('phoneNumber', user.phone_number || '');
    setValue('department', user.department || '');
    setShowModal(true);
  };

  const handleViewUser = (user) => {
    setModalMode('view');
    setSelectedUser(user);
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      const userData = {
        first_name: data.firstName,
        last_name: data.lastName,
        email: data.email,
        role: data.role,
        phone_number: data.phoneNumber || '',
        department: data.department || ''
      };

      console.log('📤 Submitting user data:', userData);

      if (modalMode === 'add') {
        console.log('🔄 Creating new user...');
        await adminAPI.createUser(userData);
        toast.success('User created successfully');
      } else {
        console.log(`🔄 Updating user ${selectedUser.id || selectedUser.user_id}...`);
        const userId = selectedUser.id || selectedUser.user_id;
        await adminAPI.updateUser(userId, userData);
        toast.success('User updated successfully');
      }

      setShowModal(false);
      reset();
      await fetchUsers();
    } catch (error) {
      console.error('❌ Error submitting form:', error);
      let errorMessage = 'Operation failed';
      if (error.response?.data) {
        const errorData = error.response.data;
        if (typeof errorData === 'object') {
          const errorMessages = Object.entries(errorData)
            .map(([field, messages]) => {
              const messageArray = Array.isArray(messages) ? messages : [messages];
              return `${field}: ${messageArray.join(', ')}`;
            })
            .join('; ');
          errorMessage = errorMessages;
        } else if (errorData.detail) {
          errorMessage = errorData.detail;
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        console.log('🗑️ Deleting user:', userId);
        await adminAPI.deleteUser(userId);
        toast.success('User deleted successfully');
        await fetchUsers();
      } catch (error) {
        console.error('❌ Error deleting user:', error);
        const errorMessage = error.response?.data?.detail || error.message || 'Failed to delete user';
        toast.error(errorMessage);
      }
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedUsers.length === 0) {
      toast.warning('Please select users first');
      return;
    }

    try {
      console.log(`🔄 Performing bulk action: ${action} on ${selectedUsers.length} users`);
      
      if (action === 'export') {
        handleExport(users, selectedUsers, filteredUsers)('csv', true);
        return;
      }

      if (action === 'delete' && !window.confirm(`Delete ${selectedUsers.length} users?`)) {
        return;
      }

      await adminAPI.bulkAction(selectedUsers, action);
      
      let message = '';
      switch (action) {
        case 'activate':
          message = `${selectedUsers.length} users activated`;
          break;
        case 'deactivate':
          message = `${selectedUsers.length} users deactivated`;
          break;
        case 'delete':
          message = `${selectedUsers.length} users deleted`;
          break;
        default:
          message = `Bulk action ${action} completed`;
      }
      
      toast.success(message);
      setSelectedUsers([]);
      await fetchUsers();
    } catch (error) {
      console.error('❌ Error performing bulk action:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Bulk action failed';
      toast.error(errorMessage);
    }
  };

  const handleImportUsers = async (file) => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    try {
      console.log('📤 Importing users...');
      const result = await adminAPI.importUsers(file, true);
      toast.success('Users imported successfully');
      if (result.errors && result.errors.length > 0) {
        console.warn('Import errors:', result.errors);
        toast.warning(`Import completed with some errors. Check console for details.`);
      }
      setShowImportModal(false);
      await fetchUsers();
    } catch (error) {
      console.error('❌ Error importing users:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to import users';
      toast.error(errorMessage);
    }
  };

  const UserModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold">
            {modalMode === 'add' ? 'Add New User' : 
             modalMode === 'edit' ? 'Edit User' : 'User Details'}
          </h3>
        </div>

        {modalMode === 'view' ? (
          <div className="p-6">
            <div className="flex items-start gap-6 mb-6">
              <div className="h-20 w-20 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-2xl font-medium text-blue-600">
                  {(selectedUser?.first_name?.[0] || '') + (selectedUser?.last_name?.[0] || '')}
                </span>
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-medium text-gray-900">
                  {selectedUser?.first_name} {selectedUser?.last_name}
                </h4>
                <p className="text-gray-600">{selectedUser?.email}</p>
                <div className="flex items-center gap-4 mt-2">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    selectedUser?.role === 'ADMIN' 
                      ? 'bg-purple-100 text-purple-800'
                      : selectedUser?.role === 'PROFESSOR'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {selectedUser?.role}
                  </span>
                  <span className="text-sm text-gray-500">
                    ID: {selectedUser?.id || selectedUser?.user_id}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600 mb-1">Phone Number</p>
                <p className="font-medium">{selectedUser?.phone_number || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Department</p>
                <p className="font-medium">{selectedUser?.department || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Date Joined</p>
                <p className="font-medium">
                  {selectedUser?.date_joined ? new Date(selectedUser.date_joined).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Last Login</p>
                <p className="font-medium">
                  {selectedUser?.last_login 
                    ? new Date(selectedUser.last_login).toLocaleDateString()
                    : 'Never'}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Status</p>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                    selectedUser?.is_active 
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {selectedUser?.is_active ? 'Active' : 'Inactive'}
                  </span>
                  {selectedUser?.is_verified && (
                    <UserCheck className="text-blue-600" size={16} />
                  )}
                </div>
              </div>
              {selectedUser?.role === 'STUDENT' && (
                <>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">GPA</p>
                    <p className="font-medium">{selectedUser?.gpa || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Credits Earned</p>
                    <p className="font-medium">{selectedUser?.credits_earned || 0}</p>
                  </div>
                </>
              )}
              {selectedUser?.role === 'PROFESSOR' && (
                <div>
                  <p className="text-sm text-gray-600 mb-1">Courses Teaching</p>
                  <p className="font-medium">{selectedUser?.courses_teaching || 0}</p>
                </div>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => handleEditUser(selectedUser)}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Edit User
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="p-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  First Name
                </label>
                <input
                  type="text"
                  {...register('firstName')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.firstName ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.firstName && (
                  <p className="mt-1 text-sm text-red-500">{errors.firstName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Last Name
                </label>
                <input
                  type="text"
                  {...register('lastName')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.lastName ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.lastName && (
                  <p className="mt-1 text-sm text-red-500">{errors.lastName.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  {...register('email')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.email ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-500">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Role
                </label>
                <select
                  {...register('role')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.role ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Role</option>
                  <option value="STUDENT">Student</option>
                  <option value="PROFESSOR">Professor</option>
                  <option value="FINANCE">Finance</option>
                  <option value="ADMIN">Administrator</option>
                </select>
                {errors.role && (
                  <p className="mt-1 text-sm text-red-500">{errors.role.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  {...register('phoneNumber')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="+235 66 12 34 56"
                />
              </div>

              {(watchRole === 'STUDENT' || watchRole === 'PROFESSOR') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <select
                    {...register('department')}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                      errors.department ? 'border-red-500' : 'border-gray-300'
                    }`}
                  >
                    <option value="">Select Department</option>
                    {departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                  {errors.department && (
                    <p className="mt-1 text-sm text-red-500">{errors.department.message}</p>
                  )}
                </div>
              )}
            </div>

            {modalMode === 'add' && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <Shield className="inline mr-2" size={16} />
                  A temporary password will be generated and sent to the user's email address.
                </p>
              </div>
            )}

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Processing...' : modalMode === 'add' ? 'Create User' : 'Update User'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  const ImportModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md">
        <div className="p-6">
          <h3 className="text-xl font-semibold mb-4">Import Users</h3>
          
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
            <Upload className="mx-auto text-gray-400 mb-4" size={48} />
            <p className="text-gray-600 mb-2">Drop your CSV file here or click to browse</p>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => handleImportUsers(e.target.files[0])}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="inline-block px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
            >
              Select File
            </label>
          </div>

          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">CSV format required:</p>
            <code className="text-xs bg-white p-2 block rounded">
              first_name,last_name,email,role,department,phone_number
            </code>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setShowImportModal(false)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <a
              href="/api/auth/admin/users/template/"
              download
              className="flex-1 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-center"
            >
              Download Template
            </a>
          </div>
        </div>
      </div>
    </div>
  );

  if (loading && users.length === 0) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading users...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">User Management</h2>
            <p className="text-gray-600 mt-1">Manage all users in the system</p>
          </div>
          
          <button
            onClick={async () => {
              console.log('🧪 Testing adminAPI...');
              try {
                const testUsers = await adminAPI.getUsers();
                console.log('✅ adminAPI.getUsers() success:', testUsers.length, 'users');
                toast.success(`adminAPI working! Found ${testUsers.length} users`);
              } catch (error) {
                console.error('❌ adminAPI.getUsers() failed:', error);
                toast.error('adminAPI failed: ' + error.message);
              }
            }}
            className="px-3 py-1 text-sm bg-yellow-100 hover:bg-yellow-200 text-yellow-700 rounded-lg"
          >
            Test API
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <Users className="text-gray-400" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Students</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.role === 'STUDENT').length}
              </p>
            </div>
            <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Users className="text-green-600" size={20} />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Professors</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.role === 'PROFESSOR').length}
              </p>
            </div>
            <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="text-blue-600" size={20} />
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">
                {users.filter(u => u.is_active).length}
              </p>
            </div>
            <div className="h-10 w-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <UserCheck className="text-purple-600" size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Actions Bar */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search users by name, email or ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex gap-3">
            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
            >
              <option value="all">All Roles</option>
              <option value="ADMIN">Administrators</option>
              <option value="PROFESSOR">Professors</option>
              <option value="STUDENT">Students</option>
              <option value="FINANCE">Finance</option>
            </select>

            <select
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
            >
              <option value="all">All Departments</option>
              {departments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            
            <button className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2">
              <Filter size={16} />
              More Filters
            </button>

            {selectedUsers.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowBulkActions(!showBulkActions)}
                  className="px-4 py-2 bg-yellow-50 border border-yellow-300 text-yellow-700 rounded-lg hover:bg-yellow-100 flex items-center gap-2"
                >
                  Bulk Actions ({selectedUsers.length})
                  <ChevronDown size={16} />
                </button>
                
                {showBulkActions && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-10">
                    <button
                      onClick={() => handleBulkAction('activate')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <Check size={16} />
                      Activate Selected
                    </button>
                    <button
                      onClick={() => handleBulkAction('deactivate')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <X size={16} />
                      Deactivate Selected
                    </button>
                    <button
                      onClick={() => handleBulkAction('export')}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                    >
                      <Download size={16} />
                      Export Selected
                    </button>
                    <hr className="my-2" />
                    <button
                      onClick={() => handleBulkAction('delete')}
                      className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                    >
                      <Trash2 size={16} />
                      Delete Selected
                    </button>
                  </div>
                )}
              </div>
            )}
            
            <button
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
            >
              <Upload size={16} />
              Import
            </button>
            
            <ExportDropdown users={users} selectedUsers={selectedUsers} filteredUsers={filteredUsers} />
            
            <button
              onClick={handleAddUser}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus size={16} />
              Add User
            </button>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                <input
                  type="checkbox"
                  checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedUsers(filteredUsers.map(user => user.id || user.user_id));
                    } else {
                      setSelectedUsers([]);
                    }
                  }}
                />
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-6 py-12 text-center">
                  <div className="text-gray-500">
                    <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-sm font-medium text-gray-900 mb-1">No users found</h3>
                    <p className="text-sm text-gray-500">
                      {users.length === 0 
                        ? "Get started by adding your first user."
                        : "Try adjusting your search or filter criteria."
                      }
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => {
                const userId = user.id || user.user_id;
                return (
                  <tr key={userId} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.includes(userId)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedUsers([...selectedUsers, userId]);
                          } else {
                            setSelectedUsers(selectedUsers.filter(id => id !== userId));
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-blue-600 font-medium">
                            {(user.first_name?.[0] || '') + (user.last_name?.[0] || '')}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.first_name} {user.last_name}
                          </div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                          <div className="text-xs text-gray-400">ID: {userId}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.role === 'ADMIN' 
                          ? 'bg-purple-100 text-purple-800'
                          : user.role === 'PROFESSOR'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {user.department || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.is_active 
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {user.is_verified && (
                          <UserCheck className="text-blue-600" size={16} />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleViewUser(user)}
                          className="text-gray-600 hover:text-blue-600"
                          title="View"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => handleEditUser(user)}
                          className="text-gray-600 hover:text-blue-600"
                          title="Edit"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(userId)}
                          className="text-gray-600 hover:text-red-600"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filteredUsers.length > 0 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-700">
            Showing {filteredUsers.length} of {users.length} results
          </p>
          <div className="flex gap-2">
            <button className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">
              Previous
            </button>
            <button className="px-3 py-1 bg-blue-600 text-white rounded">1</button>
            <button className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">2</button>
            <button className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">3</button>
            <button className="px-3 py-1 border border-gray-300 rounded hover:bg-gray-50">
              Next
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showModal && <UserModal />}
      {showImportModal && <ImportModal />}
    </div>
  );
};

export default UserManagement;