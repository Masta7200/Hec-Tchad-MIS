import React, { useState, useEffect } from 'react';
import { Settings, Save, University, Mail, Phone, MapPin, CreditCard, Bell, Shield, Globe, Clock, Users, BookOpen } from 'lucide-react';

const SystemSettings = () => {
  const [settings, setSettings] = useState({
    // University Information
    university_name: 'Université HEC TCHAD',
    university_code: 'HEC-TD',
    support_email: 'support@hec-tchad.edu',
    admin_email: 'admin@hec-tchad.edu',
    contact_phone: '+235 66 XX XX XX',
    address: 'N\'Djamena, Chad',
    website_url: 'https://hec-tchad.edu',
    
    // Academic Settings
    current_semester: 'Fall 2025',
    academic_year: '2024-2025',
    registration_deadline: '2025-09-15',
    late_registration_fee: '25000',
    max_course_load: '6',
    min_course_load: '3',
    grading_scale: 'A-F',
    passing_grade: 'C',
    
    // Payment Settings
    tuition_per_credit: '50000',
    late_payment_fee: '15000',
    payment_deadline_days: '30',
    accepted_payment_methods: ['Mobile Money', 'Bank Transfer', 'Cash'],
    currency: 'XAF',
    
    // System Settings
    session_timeout: '60',
    max_login_attempts: '5',
    password_min_length: '8',
    enable_notifications: true,
    enable_email_alerts: true,
    enable_sms_alerts: false,
    maintenance_mode: false,
    
    // AI Features
    enable_ai_recommendations: true,
    enable_chatbot: true,
    ai_performance_insights: true,
    auto_grade_detection: false,
  });

  const [activeTab, setActiveTab] = useState('university');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [lastSaved, setLastSaved] = useState(null);

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('hec_system_settings');
    if (savedSettings) {
      setSettings(JSON.parse(savedSettings));
    }
    const lastSavedTime = localStorage.getItem('hec_settings_last_saved');
    if (lastSavedTime) {
      setLastSaved(new Date(lastSavedTime));
    }
  }, []);

  const handleInputChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleArrayChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value.split(',').map(item => item.trim()).filter(item => item)
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Save to localStorage
      localStorage.setItem('hec_system_settings', JSON.stringify(settings));
      const saveTime = new Date();
      localStorage.setItem('hec_settings_last_saved', saveTime.toISOString());
      setLastSaved(saveTime);
      
      setMessage('✅ System settings updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('❌ Failed to update settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const resetToDefaults = () => {
    const confirmed = window.confirm('Are you sure you want to reset all settings to defaults? This action cannot be undone.');
    if (confirmed) {
      localStorage.removeItem('hec_system_settings');
      localStorage.removeItem('hec_settings_last_saved');
      window.location.reload();
    }
  };

  const TabButton = ({ id, label, icon: Icon, active }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
        active 
          ? 'bg-blue-600 text-white' 
          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
      }`}
    >
      <Icon size={16} />
      {label}
    </button>
  );

  const InputField = ({ label, field, type = 'text', placeholder }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        type={type}
        value={settings[field] || ''}
        onChange={(e) => handleInputChange(field, e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
    </div>
  );

  const SelectField = ({ label, field, options }) => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <select
        value={settings[field] || ''}
        onChange={(e) => handleInputChange(field, e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );

  const ToggleField = ({ label, field, description }) => (
    <div className="flex items-center justify-between">
      <div>
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
        {description && (
          <p className="text-xs text-gray-500">{description}</p>
        )}
      </div>
      <label className="relative inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          checked={settings[field] || false}
          onChange={(e) => handleInputChange(field, e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
      </label>
    </div>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case 'university':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">University Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField label="University Name" field="university_name" />
              <InputField label="University Code" field="university_code" />
              <InputField label="Support Email" field="support_email" type="email" />
              <InputField label="Admin Email" field="admin_email" type="email" />
              <InputField label="Contact Phone" field="contact_phone" type="tel" />
              <InputField label="Address" field="address" />
              <InputField label="Website URL" field="website_url" type="url" />
            </div>
          </div>
        );

      case 'academic':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Academic Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField label="Current Semester" field="current_semester" />
              <InputField label="Academic Year" field="academic_year" />
              <InputField label="Registration Deadline" field="registration_deadline" type="date" />
              <InputField label="Late Registration Fee (XAF)" field="late_registration_fee" type="number" />
              <InputField label="Maximum Course Load" field="max_course_load" type="number" />
              <InputField label="Minimum Course Load" field="min_course_load" type="number" />
              <SelectField 
                label="Grading Scale" 
                field="grading_scale" 
                options={[
                  { value: 'A-F', label: 'A-F Scale' },
                  { value: '0-20', label: '0-20 Scale' },
                  { value: '0-100', label: '0-100 Scale' }
                ]} 
              />
              <SelectField 
                label="Passing Grade" 
                field="passing_grade" 
                options={[
                  { value: 'C', label: 'C (70%)' },
                  { value: 'D', label: 'D (60%)' },
                  { value: '10', label: '10/20' },
                  { value: '12', label: '12/20' }
                ]} 
              />
            </div>
          </div>
        );

      case 'payments':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Payment Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField label="Tuition per Credit (XAF)" field="tuition_per_credit" type="number" />
              <InputField label="Late Payment Fee (XAF)" field="late_payment_fee" type="number" />
              <InputField label="Payment Deadline (Days)" field="payment_deadline_days" type="number" />
              <SelectField 
                label="Currency" 
                field="currency" 
                options={[
                  { value: 'XAF', label: 'XAF (CFA Franc)' },
                  { value: 'USD', label: 'USD (US Dollar)' },
                  { value: 'EUR', label: 'EUR (Euro)' }
                ]} 
              />
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Accepted Payment Methods (comma separated)
                </label>
                <input
                  type="text"
                  value={settings.accepted_payment_methods?.join(', ') || ''}
                  onChange={(e) => handleArrayChange('accepted_payment_methods', e.target.value)}
                  placeholder="Mobile Money, Bank Transfer, Cash"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        );

      case 'system':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">System Configuration</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InputField label="Session Timeout (minutes)" field="session_timeout" type="number" />
              <InputField label="Max Login Attempts" field="max_login_attempts" type="number" />
              <InputField label="Password Minimum Length" field="password_min_length" type="number" />
            </div>
            <div className="space-y-4 mt-6">
              <ToggleField 
                label="Enable Notifications" 
                field="enable_notifications"
                description="Allow system-wide notifications"
              />
              <ToggleField 
                label="Enable Email Alerts" 
                field="enable_email_alerts"
                description="Send automated email notifications"
              />
              <ToggleField 
                label="Enable SMS Alerts" 
                field="enable_sms_alerts"
                description="Send SMS notifications for critical events"
              />
              <ToggleField 
                label="Maintenance Mode" 
                field="maintenance_mode"
                description="Enable to prevent student access during updates"
              />
            </div>
          </div>
        );

      case 'ai':
        return (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">AI Features Configuration</h3>
            <div className="space-y-4">
              <ToggleField 
                label="AI Course Recommendations" 
                field="enable_ai_recommendations"
                description="Provide personalized course suggestions to students"
              />
              <ToggleField 
                label="AI Chatbot" 
                field="enable_chatbot"
                description="24/7 virtual assistant for student queries"
              />
              <ToggleField 
                label="AI Performance Insights" 
                field="ai_performance_insights"
                description="Generate AI-powered academic performance analytics"
              />
              <ToggleField 
                label="Automated Grade Detection" 
                field="auto_grade_detection"
                description="AI-assisted grading for assignments and exams"
              />
            </div>
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">AI Feature Benefits:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Personalized learning recommendations</li>
                <li>• Improved student engagement</li>
                <li>• Automated administrative tasks</li>
                <li>• Data-driven decision making</li>
              </ul>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-gray-50 min-h-screen">
      <div className="bg-white rounded-lg shadow-sm border">
        {/* Header */}
        <div className="border-b border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Settings className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
                <p className="text-gray-600">Configure HEC TCHAD system parameters</p>
              </div>
            </div>
            {lastSaved && (
              <div className="text-sm text-gray-500">
                Last saved: {lastSaved.toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 px-6">
          <div className="flex space-x-2 py-4 overflow-x-auto">
            <TabButton id="university" label="University" icon={University} active={activeTab === 'university'} />
            <TabButton id="academic" label="Academic" icon={BookOpen} active={activeTab === 'academic'} />
            <TabButton id="payments" label="Payments" icon={CreditCard} active={activeTab === 'payments'} />
            <TabButton id="system" label="System" icon={Shield} active={activeTab === 'system'} />
            <TabButton id="ai" label="AI Features" icon={Globe} active={activeTab === 'ai'} />
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {message && (
            <div className={`mb-4 p-3 rounded-md ${
              message.includes('✅') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
            }`}>
              {message}
            </div>
          )}

          {renderTabContent()}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
          <div className="flex justify-between items-center">
            <button
              onClick={resetToDefaults}
              className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
            >
              Reset to Defaults
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save size={16} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemSettings;