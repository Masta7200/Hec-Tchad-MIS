import React, { useState, useEffect, useCallback } from 'react';
import { 
  MessageSquare, Send, Mail, Bell, Users, Filter, Search,
  Plus, Edit2, Trash2, Eye, Clock, CheckCircle, XCircle,
  Paperclip, Image, FileText, Calendar, AlertCircle, 
  Smartphone, Globe, UserCheck, BarChart3, TrendingUp,
  Bot, Hash, AtSign, Megaphone, Archive, Star, Loader2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { adminAPI } from '../../api/admin.api';

// Validation schemas
const messageSchema = yup.object({
  title: yup.string().required('Title is required'),
  content: yup.string().required('Message content is required'),
  recipientType: yup.string().required('Recipient type is required'),
  channels: yup.array().min(1, 'Select at least one channel'),
  priority: yup.string().required('Priority is required'),
  scheduledAt: yup.date().nullable()
});

const Communications = () => {
  const [activeTab, setActiveTab] = useState('messages');
  const [messages, setMessages] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('compose');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedRecipients, setSelectedRecipients] = useState([]);
  const [showChatbot, setShowChatbot] = useState(false);
  const [chatbotStats, setChatbotStats] = useState({
    totalQueries: 0,
    resolvedQueries: 0,
    avgResponseTime: 0,
    satisfaction: 0
  });
  const [stats, setStats] = useState({
    totalMessages: 0,
    sentMessages: 0,
    scheduledMessages: 0,
    avgOpenRate: 0,
    totalRecipients: 0
  });
  const [loading, setLoading] = useState(true);
  const [isBackendAvailable, setIsBackendAvailable] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm({
    resolver: yupResolver(messageSchema)
  });

  // Fetch messages with proper error handling
  const fetchMessages = useCallback(async () => {
    try {
      const params = {};
      if (searchQuery) params.search = searchQuery;
      if (filterStatus !== 'all') params.status = filterStatus;
      
      const response = await adminAPI.getMessages(params);
      
      if (response && Array.isArray(response)) {
        setMessages(response);
        setIsBackendAvailable(true);
      } else if (response && response.results) {
        setMessages(response.results);
        setIsBackendAvailable(true);
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      if (error.response?.status === 404 || error.response?.status === 500) {
        setIsBackendAvailable(false);
        setMessages([]);
      } else {
        toast.error('Failed to load messages');
      }
    }
  }, [searchQuery, filterStatus]);

  // Fetch announcements
  const fetchAnnouncements = useCallback(async () => {
    try {
      const response = await adminAPI.getAnnouncements({ active: true });
      
      if (response && Array.isArray(response)) {
        setAnnouncements(response);
      } else if (response && response.results) {
        setAnnouncements(response.results);
      } else {
        setAnnouncements([]);
      }
    } catch (error) {
      console.error('Error fetching announcements:', error);
      setAnnouncements([]);
    }
  }, []);

  // Fetch templates
  const fetchTemplates = useCallback(async () => {
    try {
      const response = await adminAPI.getMessageTemplates();
      
      if (response && Array.isArray(response)) {
        setTemplates(response);
      } else if (response && response.results) {
        setTemplates(response.results);
      } else {
        setTemplates([]);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      setTemplates([]);
    }
  }, []);

  // Fetch all communication data
  const fetchCommunications = useCallback(async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchMessages(),
        fetchAnnouncements(),
        activeTab === 'templates' && fetchTemplates()
      ].filter(Boolean));
    } catch (error) {
      console.error('Error fetching communications:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchMessages, fetchAnnouncements, fetchTemplates, activeTab]);

  // Fetch communication stats
  const fetchCommunicationStats = useCallback(async () => {
    try {
      const messageStatsResponse = await adminAPI.getMessageStatistics({ days: 30 });
      
      if (messageStatsResponse) {
        setStats({
          totalMessages: messageStatsResponse.total_messages || 0,
          sentMessages: messageStatsResponse.sent_messages || 0,
          scheduledMessages: messageStatsResponse.scheduled_messages || 0,
          avgOpenRate: messageStatsResponse.average_open_rate || 0,
          totalRecipients: messageStatsResponse.total_recipients || 0
        });
      }

      // Fetch chatbot stats
      const chatbotStatsResponse = await adminAPI.getChatbotStats({ days: 30 });
      
      if (chatbotStatsResponse) {
        setChatbotStats({
          totalQueries: chatbotStatsResponse.total_queries || 0,
          resolvedQueries: chatbotStatsResponse.resolved_queries || 0,
          avgResponseTime: chatbotStatsResponse.avg_response_time || 0,
          satisfaction: chatbotStatsResponse.avg_satisfaction || 0
        });
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, []);

  // Initial data fetch
  useEffect(() => {
    fetchCommunications();
    fetchCommunicationStats();
  }, []);

  // Refetch when search or filter changes
  useEffect(() => {
    if (!loading) {
      fetchMessages();
    }
  }, [searchQuery, filterStatus, fetchMessages]);

  // Refetch when tab changes
  useEffect(() => {
    if (activeTab === 'templates' && templates.length === 0) {
      fetchTemplates();
    }
  }, [activeTab, fetchTemplates, templates.length]);

  const handleComposeMessage = () => {
    setModalMode('compose');
    reset();
    setSelectedRecipients([]);
    setShowModal(true);
  };

  const handleViewMessage = (message) => {
    setSelectedMessage(message);
    setModalMode('view');
    setShowModal(true);
  };

  const handleEditMessage = (message) => {
    setSelectedMessage(message);
    setModalMode('edit');
    setValue('title', message.title);
    setValue('content', message.content || message.message);
    setValue('recipientType', message.recipient_type || message.recipientType);
    setValue('channels', message.channels || []);
    setValue('priority', message.priority);
    setValue('scheduledAt', message.scheduled_at || message.scheduledAt);
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    try {
      const payload = {
        title: data.title,
        content: data.content,
        recipient_type: data.recipientType,
        channels: data.channels,
        priority: data.priority.toUpperCase(),
        scheduled_at: data.scheduledAt,
        send_immediately: !data.scheduledAt
      };

      if (modalMode === 'compose') {
        await adminAPI.sendMessage(payload);
        toast.success('Message created successfully');
      } else {
        await adminAPI.updateMessage(selectedMessage.id, payload);
        toast.success('Message updated successfully');
      }
      
      setShowModal(false);
      fetchMessages();
      fetchCommunicationStats();
    } catch (error) {
      console.error('Error submitting message:', error);
      if (error.response?.data?.detail) {
        toast.error(error.response.data.detail);
      } else {
        toast.error(`Failed to ${modalMode === 'compose' ? 'send' : 'update'} message`);
      }
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await adminAPI.deleteMessage(messageId);
        toast.success('Message deleted successfully');
        fetchMessages();
        fetchCommunicationStats();
      } catch (error) {
        console.error('Error deleting message:', error);
        toast.error('Failed to delete message');
      }
    }
  };

  const handleDeleteAnnouncement = async (announcementId) => {
    if (window.confirm('Are you sure you want to delete this announcement?')) {
      try {
        await adminAPI.deleteAnnouncement(announcementId);
        toast.success('Announcement deleted successfully');
        fetchAnnouncements();
      } catch (error) {
        console.error('Error deleting announcement:', error);
        toast.error('Failed to delete announcement');
      }
    }
  };

  // AI Chatbot Component
  const ChatbotInterface = () => {
    const [chatMessages, setChatMessages] = useState([
      {
        id: 1,
        type: 'bot',
        message: "Hello! I'm the IAMS AI Assistant. How can I help you today?",
        timestamp: new Date()
      }
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isTyping, setIsTyping] = useState(false);

    const adminQuickQuestions = [
      "How do I add a user?",
      "Show me reports",
      "Send announcement",
      "Reset password",
      "How do I manage courses?",
      "Approve pending requests",
      "Payment status"
    ];

    const handleSendMessage = async (msg) => {
      const message = msg || inputMessage.trim();
      if (!message) return;

      // Add user message
      const userMessage = {
        id: Date.now(),
        type: 'user',
        message: message,
        timestamp: new Date()
      };

      setChatMessages(prev => [...prev, userMessage]);
      const currentMessage = message;
      setInputMessage('');
      setIsTyping(true);

      try {
        const response = await adminAPI.sendChatbotQuery({ query: currentMessage });
        
        const botResponse = {
          id: Date.now() + 1,
          type: 'bot',
          message: response.response || 'I received your message!',
          timestamp: new Date(),
          confidence: response.confidence || 0.85
        };

        setChatMessages(prev => [...prev, botResponse]);
      } catch (error) {
        console.error('Chatbot error:', error);
        
        // Provide a helpful response even if the backend is unavailable
        const botResponse = {
          id: Date.now() + 1,
          type: 'bot',
          message: "I'm having trouble connecting to the server. Please try again later or contact support.",
          timestamp: new Date(),
          confidence: 0
        };

        setChatMessages(prev => [...prev, botResponse]);
      } finally {
        setIsTyping(false);
      }
    };

    const handleKeyPress = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    };

    return (
      <div className="fixed bottom-4 right-4 z-50">
        {showChatbot ? (
          <div className="bg-white rounded-lg shadow-xl w-96 h-[600px] flex flex-col">
            <div className="bg-blue-600 text-white p-4 rounded-t-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot size={24} />
                <div>
                  <h4 className="font-semibold">IAMS AI Assistant</h4>
                  <p className="text-xs opacity-90">Always here to help</p>
                </div>
              </div>
              <button
                onClick={() => setShowChatbot(false)}
                className="text-white hover:text-gray-200"
              >
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
              <div className="space-y-4">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className={`flex gap-2 ${msg.type === 'user' ? 'justify-end' : ''}`}>
                    {msg.type === 'bot' && (
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                        <Bot size={16} className="text-white" />
                      </div>
                    )}
                    <div className={`flex-1 p-3 rounded-lg max-w-[80%] ${
                      msg.type === 'user' 
                        ? 'bg-blue-600 text-white ml-auto' 
                        : 'bg-white'
                    }`}>
                      <p className="text-sm">{msg.message}</p>
                      <p className={`text-xs mt-1 ${
                        msg.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                      }`}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
                
                {isTyping && (
                  <div className="flex gap-2">
                    <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                      <Bot size={16} className="text-white" />
                    </div>
                    <div className="flex-1 bg-white p-3 rounded-lg">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Type your message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                  rows="1"
                  disabled={isTyping}
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isTyping}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Send size={16} />
                </button>
              </div>

              {/* Quick Questions */}
              <div className="flex flex-wrap gap-2 mb-2">
                {adminQuickQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(q)}
                    className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs hover:bg-blue-200 transition"
                    type="button"
                    disabled={isTyping}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowChatbot(true)}
            className="bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 flex items-center gap-2 group"
          >
            <Bot size={24} />
            <span className="pr-2 group-hover:scale-105 transition-transform">AI Assistant</span>
          </button>
        )}
      </div>
    );
  };

  const MessageModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold">
            {modalMode === 'compose' ? 'Compose Message' : 
             modalMode === 'edit' ? 'Edit Message' : 'Message Details'}
          </h3>
        </div>

        {modalMode === 'view' ? (
          <div className="p-6">
            <div className="mb-6">
              <h4 className="text-xl font-semibold text-gray-900 mb-2">
                {selectedMessage?.title}
              </h4>
              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span className="flex items-center gap-1">
                  <Clock size={14} />
                  {selectedMessage?.sent_at || selectedMessage?.scheduled_at || 'Not scheduled'}
                </span>
                <span className="flex items-center gap-1">
                  <Users size={14} />
                  {selectedMessage?.recipient_count || 0} recipients
                </span>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                  selectedMessage?.priority === 'HIGH' || selectedMessage?.priority === 'high'
                    ? 'bg-red-100 text-red-800'
                    : selectedMessage?.priority === 'MEDIUM' || selectedMessage?.priority === 'medium'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {selectedMessage?.priority?.toLowerCase()} priority
                </span>
              </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg mb-6">
              <p className="text-gray-700 whitespace-pre-wrap">{selectedMessage?.content || selectedMessage?.message}</p>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-6">
              <div>
                <h5 className="font-medium text-gray-900 mb-3">Delivery Channels</h5>
                <div className="flex gap-3">
                  {selectedMessage?.channels?.includes('EMAIL') && (
                    <div className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                      <Mail size={14} />
                      Email
                    </div>
                  )}
                  {selectedMessage?.channels?.includes('SMS') && (
                    <div className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                      <Smartphone size={14} />
                      SMS
                    </div>
                  )}
                  {selectedMessage?.channels?.includes('APP') && (
                    <div className="flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                      <Bell size={14} />
                      App
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h5 className="font-medium text-gray-900 mb-3">Performance Metrics</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Open Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{selectedMessage?.open_rate || 0}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Click Rate</p>
                    <p className="text-2xl font-bold text-gray-900">{selectedMessage?.click_rate || 0}%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              {selectedMessage?.status !== 'SENT' && (
                <button
                  onClick={() => handleEditMessage(selectedMessage)}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Edit Message
                </button>
              )}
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
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message Title
                </label>
                <input
                  type="text"
                  {...register('title')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.title ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="Enter message title"
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-500">{errors.title.message}</p>
                )}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message Content
                </label>
                <textarea
                  {...register('content')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.content ? 'border-red-500' : 'border-gray-300'
                  }`}
                  rows="6"
                  placeholder="Type your message here..."
                />
                {errors.content && (
                  <p className="mt-1 text-sm text-red-500">{errors.content.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recipient Type
                </label>
                <select
                  {...register('recipientType')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.recipientType ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Recipients</option>
                  <option value="ALL">All Users</option>
                  <option value="ALL_STUDENTS">All Students</option>
                  <option value="ALL_PROFESSORS">All Professors</option>
                  <option value="DEPARTMENT">Specific Department</option>
                  <option value="COURSE">Specific Course</option>
                  <option value="SELECTED">Selected Users</option>
                </select>
                {errors.recipientType && (
                  <p className="mt-1 text-sm text-red-500">{errors.recipientType.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Priority
                </label>
                <select
                  {...register('priority')}
                  className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${
                    errors.priority ? 'border-red-500' : 'border-gray-300'
                  }`}
                >
                  <option value="">Select Priority</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                {errors.priority && (
                  <p className="mt-1 text-sm text-red-500">{errors.priority.message}</p>
                )}
              </div>

              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Delivery Channels
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      value="EMAIL"
                      {...register('channels')}
                      className="mr-2"
                    />
                    <Mail className="mr-1" size={16} />
                    Email
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      value="SMS"
                      {...register('channels')}
                      className="mr-2"
                    />
                    <Smartphone className="mr-1" size={16} />
                    SMS
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      value="APP"
                      {...register('channels')}
                      className="mr-2"
                    />
                    <Bell className="mr-1" size={16} />
                    In-App
                  </label>
                </div>
                {errors.channels && (
                  <p className="mt-1 text-sm text-red-500">{errors.channels.message}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Schedule Send (Optional)
                </label>
                <input
                  type="datetime-local"
                  {...register('scheduledAt')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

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
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                {modalMode === 'compose' ? 'Send Message' : 'Update Message'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading communications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Communication Center</h2>
        <p className="text-gray-600 mt-1">Manage all communications and announcements</p>
      </div>

      {!isBackendAvailable && (
        <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="text-yellow-600" size={20} />
            <p className="text-sm text-yellow-800">
              Communication services are currently unavailable. Some features may be limited.
            </p>
          </div>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Messages</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalMessages}</p>
            </div>
            <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <MessageSquare className="text-blue-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Sent Messages</p>
              <p className="text-2xl font-bold text-gray-900">{stats.sentMessages}</p>
            </div>
            <div className="h-10 w-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Scheduled</p>
              <p className="text-2xl font-bold text-gray-900">{stats.scheduledMessages}</p>
            </div>
            <div className="h-10 w-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Clock className="text-purple-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Open Rate</p>
              <p className="text-2xl font-bold text-gray-900">{stats.avgOpenRate.toFixed(1)}%</p>
            </div>
            <div className="h-10 w-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-orange-600" size={20} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Recipients</p>
              <p className="text-xl font-bold text-gray-900">{stats.totalRecipients.toLocaleString()}</p>
            </div>
            <div className="h-10 w-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Users className="text-yellow-600" size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="border-b border-gray-200">
          <nav className="flex">
            {['messages', 'announcements', 'templates', 'chatbot'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'chatbot' ? 'AI Chatbot' : tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'messages' && (
            <>
              {/* Actions Bar */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search messages..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                
                <div className="flex gap-3">
                  <select
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="SENT">Sent</option>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                  
                  <button
                    onClick={handleComposeMessage}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                  >
                    <Plus size={16} />
                    Compose Message
                  </button>
                </div>
              </div>

              {/* Messages Table */}
              {messages.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Message</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recipients</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Channels</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Performance</th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {messages.map((message) => (
                        <tr key={message.id || message.message_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{message.title}</p>
                              <p className="text-xs text-gray-500">
                                {message.sent_at || message.scheduled_at || 'Draft'}
                              </p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Users size={16} className="text-gray-400" />
                              <span className="text-sm text-gray-900">{message.recipient_count || 0}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2">
                              {(message.channels || message.channel_list || []).map((channel) => (
                                <span
                                  key={channel}
                                  className="inline-flex px-2 py-1 text-xs font-medium rounded bg-gray-100 text-gray-700"
                                >
                                  {channel.toLowerCase()}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                              message.status === 'SENT'
                                ? 'bg-green-100 text-green-800'
                                : message.status === 'SCHEDULED'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {message.status?.toLowerCase() || 'draft'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {message.status === 'SENT' && (
                              <div className="text-sm">
                                <p>Open: {message.open_rate || 0}%</p>
                                <p>Click: {message.click_rate || 0}%</p>
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleViewMessage(message)}
                                className="text-gray-600 hover:text-blue-600"
                              >
                                <Eye size={16} />
                              </button>
                              {message.status !== 'SENT' && (
                                <button
                                  onClick={() => handleEditMessage(message)}
                                  className="text-gray-600 hover:text-blue-600"
                                >
                                  <Edit2 size={16} />
                                </button>
                              )}
                              <button 
                                onClick={() => handleDeleteMessage(message.id || message.message_id)}
                                className="text-gray-600 hover:text-red-600"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No messages found</h3>
                  <p className="text-gray-600 mb-6">Start by composing your first message</p>
                  <button
                    onClick={handleComposeMessage}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Compose Message
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'announcements' && (
            <div className="space-y-4">
              <div className="flex justify-end mb-4">
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
                  <Plus size={16} />
                  Create Announcement
                </button>
              </div>

              {announcements.length > 0 ? (
                announcements.map((announcement) => (
                  <div key={announcement.id || announcement.announcement_id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="text-lg font-semibold text-gray-900">{announcement.title}</h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {new Date(announcement.start_date).toLocaleDateString()} - {new Date(announcement.end_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          announcement.priority === 'HIGH'
                            ? 'bg-red-100 text-red-800'
                            : announcement.priority === 'MEDIUM'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {announcement.priority?.toLowerCase() || 'medium'}
                        </span>
                        {(announcement.is_active || announcement.is_current) && (
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            Active
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <p className="text-gray-700 mb-4">{announcement.content}</p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Eye size={16} />
                        <span>{announcement.view_count || 0} views</span>
                      </div>
                      <div className="flex gap-2">
                        <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteAnnouncement(announcement.id || announcement.announcement_id)}
                          className="text-red-600 hover:text-red-700 text-sm font-medium"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <Megaphone className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No announcements</h3>
                  <p className="text-gray-600">Create announcements to share important information</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'templates' && (
            <div>
              {templates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templates.map((template) => (
                    <div key={template.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <h4 className="font-semibold text-gray-900 mb-2">{template.name}</h4>
                      <p className="text-sm text-gray-600 mb-3">{template.subject}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">{template.template_type}</span>
                        <div className="flex gap-2">
                          <button className="text-blue-600 hover:text-blue-700 text-sm">Use</button>
                          <button className="text-gray-600 hover:text-gray-700 text-sm">Edit</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No templates</h3>
                  <p className="text-gray-600 mb-6">Create reusable message templates</p>
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                    Create Template
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'chatbot' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-gray-600">Total Queries</p>
                    <MessageSquare className="text-blue-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{chatbotStats.totalQueries.toLocaleString()}</p>
                  <p className="text-xs text-gray-600 mt-1">Last 30 days</p>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-gray-600">Resolved</p>
                    <CheckCircle className="text-green-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{chatbotStats.resolvedQueries.toLocaleString()}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {chatbotStats.totalQueries ? ((chatbotStats.resolvedQueries / chatbotStats.totalQueries) * 100).toFixed(1) : 0}% resolution rate
                  </p>
                </div>

                <div className="bg-purple-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-gray-600">Avg Response</p>
                    <Clock className="text-purple-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{chatbotStats.avgResponseTime.toFixed(1)}s</p>
                  <p className="text-xs text-gray-600 mt-1">Response time</p>
                </div>

                <div className="bg-orange-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm text-gray-600">Satisfaction</p>
                    <Star className="text-orange-600" size={20} />
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{chatbotStats.satisfaction.toFixed(1)}%</p>
                  <p className="text-xs text-gray-600 mt-1">User satisfaction</p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                <h4 className="font-semibold text-gray-900 mb-4">Chatbot Configuration</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">AI Assistant Status</p>
                      <p className="text-sm text-gray-600">Enable or disable the chatbot</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">Auto-Response</p>
                      <p className="text-sm text-gray-600">Automatically respond to common queries</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showModal && <MessageModal />}
      <ChatbotInterface />
    </div>
  );
};

export default Communications;