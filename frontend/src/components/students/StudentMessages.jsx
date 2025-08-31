import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Paperclip,
  Smile,
  Phone,
  Video,
  Info,
  Archive,
  Star,
  StarOff,
  Reply,
  Forward,
  Trash2,
  Download,
  Eye,
  EyeOff,
  Bot,
  User,
  Users,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Zap,
  BookOpen,
  GraduationCap,
  CreditCard,
  FileText,
  Settings
} from 'lucide-react';
// import { studentApi } from '../../api/students.api'; // Commented out for frontend-only development

const StudentMessages = () => {
  const [activeTab, setActiveTab] = useState('messages');
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatbotMessages, setChatbotMessages] = useState([]);
  const [chatbotInput, setChatbotInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const chatbotEndRef = useRef(null);

  // Mock conversations data (messages from professors)
  const mockConversations = [
    {
      id: 1,
      type: 'professor',
      name: 'Dr. Smith',
      course: 'CS301 - Data Structures',
      avatar: null,
      lastMessage: 'Your assignment submission was excellent. Great work on the binary tree implementation!',
      lastMessageTime: '2024-01-17T15:30:00',
      unreadCount: 0,
      isOnline: true,
      isPinned: true
    },
    {
      id: 2,
      type: 'professor',
      name: 'Prof. Johnson',
      course: 'MATH201 - Calculus II',
      avatar: null,
      lastMessage: 'Please review the integration techniques for next week\'s exam.',
      lastMessageTime: '2024-01-17T11:20:00',
      unreadCount: 2,
      isOnline: false,
      isPinned: false
    },
    {
      id: 3,
      type: 'professor',
      name: 'Dr. Wilson',
      course: 'PHYS201 - Physics II',
      avatar: null,
      lastMessage: 'Lab report deadline extended to Friday. Please submit your electromagnetic induction analysis.',
      lastMessageTime: '2024-01-16T16:45:00',
      unreadCount: 1,
      isOnline: true,
      isPinned: false
    },
    {
      id: 4,
      type: 'admin',
      name: 'Academic Office',
      course: 'Administration',
      avatar: null,
      lastMessage: 'Your transcript request has been processed and is ready for pickup.',
      lastMessageTime: '2024-01-16T09:30:00',
      unreadCount: 0,
      isOnline: true,
      isPinned: false
    },
    {
      id: 5,
      type: 'professor',
      name: 'Prof. Davis',
      course: 'ENG101 - English Composition',
      avatar: null,
      lastMessage: 'Great improvement in your writing style. Keep up the excellent work!',
      lastMessageTime: '2024-01-15T14:15:00',
      unreadCount: 0,
      isOnline: false,
      isPinned: false
    }
  ];

  // Mock messages for selected conversation
  const mockMessages = {
    1: [
      {
        id: 1,
        senderId: 'dr_smith',
        senderName: 'Dr. Smith',
        content: 'Hello! I wanted to discuss your recent assignment submission.',
        timestamp: '2024-01-17T14:00:00',
        isFromMe: false,
        messageType: 'text',
        status: 'read'
      },
      {
        id: 2,
        senderId: 'student',
        senderName: 'You',
        content: 'Thank you, Dr. Smith. I\'m glad to hear from you. How did I do?',
        timestamp: '2024-01-17T14:05:00',
        isFromMe: true,
        messageType: 'text',
        status: 'read'
      },
      {
        id: 3,
        senderId: 'dr_smith',
        senderName: 'Dr. Smith',
        content: 'Your assignment submission was excellent. Great work on the binary tree implementation! Your approach to handling edge cases was particularly impressive.',
        timestamp: '2024-01-17T15:30:00',
        isFromMe: false,
        messageType: 'text',
        status: 'delivered'
      }
    ],
    2: [
      {
        id: 1,
        senderId: 'prof_johnson',
        senderName: 'Prof. Johnson',
        content: 'Please review the integration techniques for next week\'s exam.',
        timestamp: '2024-01-17T11:20:00',
        isFromMe: false,
        messageType: 'text',
        status: 'unread'
      },
      {
        id: 2,
        senderId: 'prof_johnson',
        senderName: 'Prof. Johnson',
        content: 'I\'ve attached the study guide for your reference.',
        timestamp: '2024-01-17T11:22:00',
        isFromMe: false,
        messageType: 'file',
        fileName: 'Integration_Study_Guide.pdf',
        fileSize: '2.4 MB',
        status: 'unread'
      }
    ]
  };

  // Mock chatbot initial message and common queries
  const mockChatbotData = {
    welcomeMessage: {
      id: 'welcome',
      content: 'Hello! I\'m your HEC TCHAD virtual assistant. I can help you with common questions about courses, payments, schedules, and more. How can I assist you today?',
      timestamp: new Date().toISOString(),
      isFromBot: true,
      quickReplies: [
        'Check my grades',
        'Payment information',
        'Course schedule',
        'Assignment deadlines',
        'Library hours'
      ]
    },
    responses: {
      'check my grades': 'You can view your grades by going to the "Grades & Reports" section in your dashboard. Your current GPA is 3.85. Would you like me to show you your latest grades?',
      'payment information': 'Your current payment status: You have 1 pending payment of 450,000 FCFA due on February 15th. You can make payments through Mobile Money, Bank Transfer, or Online Wallet in the Payments section.',
      'course schedule': 'Your schedule for today includes: CS301 at 9:00 AM in Room A101, and Physics Lab at 11:00 AM in Lab C102. Would you like to see your full weekly schedule?',
      'assignment deadlines': 'You have 2 upcoming assignments: Data Structures Implementation due January 20th, and Physics Lab Report due January 25th. Both are accessible in the Assignments section.',
      'library hours': 'The HEC TCHAD Library is open Monday-Friday: 8:00 AM - 8:00 PM, Saturday: 9:00 AM - 5:00 PM, Sunday: Closed. You can access digital resources 24/7 through the Digital Library section.',
      'how to enroll': 'To enroll in courses: 1) Go to "My Courses" section, 2) Click "Available Courses" tab, 3) Browse and select courses, 4) Click "Enroll Now". Prerequisites will be automatically checked.',
      'financial aid': 'You currently have 300,000 FCFA in active financial aid. Your Academic Excellence Scholarship has a remaining balance of 50,000 FCFA. Check the Financial Aid tab for more details.',
      'transcript request': 'To request a transcript: 1) Go to your Profile section, 2) Click "Academic Records", 3) Select "Request Transcript", 4) Choose delivery method. Processing takes 3-5 business days.',
      'technical support': 'For technical issues: 1) Try refreshing the page, 2) Clear browser cache, 3) Check internet connection. If problems persist, contact IT Support at support@hec-tchad.td',
      'contact professors': 'You can message professors directly through this Messages section. They typically respond within 24 hours during business days.'
    }
  };

  // Simulate API call with mock data
  const fetchMessageData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 800));

      setConversations(mockConversations);
      
      // Initialize chatbot with welcome message
      setChatbotMessages([mockChatbotData.welcomeMessage]);
      
    } catch (err) {
      setError('Failed to fetch messages');
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessageData();
  }, []);

  useEffect(() => {
    if (selectedConversation && mockMessages[selectedConversation.id]) {
      setMessages(mockMessages[selectedConversation.id]);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, chatbotMessages]);

  const scrollToBottom = () => {
    if (activeTab === 'messages') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      chatbotEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const message = {
      id: Date.now(),
      senderId: 'student',
      senderName: 'You',
      content: newMessage,
      timestamp: new Date().toISOString(),
      isFromMe: true,
      messageType: 'text',
      status: 'sent'
    };

    setMessages(prev => [...prev, message]);
    setNewMessage('');

    // Simulate message delivery
    setTimeout(() => {
      setMessages(prev => prev.map(msg => 
        msg.id === message.id ? { ...msg, status: 'delivered' } : msg
      ));
    }, 1000);
  };

  const handleChatbotMessage = async () => {
    if (!chatbotInput.trim()) return;

    const userMessage = {
      id: Date.now(),
      content: chatbotInput,
      timestamp: new Date().toISOString(),
      isFromBot: false
    };

    setChatbotMessages(prev => [...prev, userMessage]);
    const input = chatbotInput.toLowerCase();
    setChatbotInput('');

    // Simulate typing
    setIsTyping(true);
    
    setTimeout(() => {
      setIsTyping(false);
      
      // Generate bot response
      let botResponse = mockChatbotData.responses[input];
      
      if (!botResponse) {
        // Try to match partial keywords
        const keywords = Object.keys(mockChatbotData.responses);
        const matchedKeyword = keywords.find(keyword => 
          input.includes(keyword.split(' ')[0]) || keyword.split(' ').some(word => input.includes(word))
        );
        
        if (matchedKeyword) {
          botResponse = mockChatbotData.responses[matchedKeyword];
        } else {
          botResponse = "I'm sorry, I didn't understand that. Here are some things I can help you with: check grades, payment information, course schedule, assignment deadlines, library hours, financial aid, or technical support.";
        }
      }

      const botMessage = {
        id: Date.now() + 1,
        content: botResponse,
        timestamp: new Date().toISOString(),
        isFromBot: true
      };

      setChatbotMessages(prev => [...prev, botMessage]);
    }, 1500);
  };

  const handleQuickReply = (reply) => {
    setChatbotInput(reply);
    handleChatbotMessage();
  };

  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = conv.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         conv.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         conv.lastMessage.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterType === 'all' || 
                         (filterType === 'unread' && conv.unreadCount > 0) ||
                         (filterType === 'professors' && conv.type === 'professor') ||
                         (filterType === 'admin' && conv.type === 'admin') ||
                         (filterType === 'pinned' && conv.isPinned);

    return matchesSearch && matchesFilter;
  });

  const ConversationList = () => (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Messages</h2>
          <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <Plus className="h-5 w-5" />
          </button>
        </div>
        
        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Filter */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Conversations</option>
          <option value="unread">Unread</option>
          <option value="professors">Professors</option>
          <option value="admin">Administration</option>
          <option value="pinned">Pinned</option>
        </select>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto">
        {filteredConversations.map((conversation) => (
          <div
            key={conversation.id}
            onClick={() => setSelectedConversation(conversation)}
            className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
              selectedConversation?.id === conversation.id ? 'bg-blue-50 border-blue-200' : ''
            }`}
          >
            <div className="flex items-start space-x-3">
              <div className="relative">
                <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {conversation.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                {conversation.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className={`text-sm font-medium ${conversation.unreadCount > 0 ? 'text-gray-900' : 'text-gray-700'}`}>
                      {conversation.name}
                    </h3>
                    {conversation.isPinned && (
                      <Star className="h-3 w-3 text-yellow-500 fill-current" />
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {conversation.unreadCount > 0 && (
                      <span className="bg-blue-600 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                        {conversation.unreadCount}
                      </span>
                    )}
                    <span className="text-xs text-gray-500">
                      {new Date(conversation.lastMessageTime).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mb-1">{conversation.course}</p>
                <p className={`text-sm truncate ${conversation.unreadCount > 0 ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                  {conversation.lastMessage}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const MessageContent = () => {
    if (!selectedConversation) {
      return (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Select a conversation</h3>
            <p className="text-gray-600">Choose a conversation from the sidebar to start messaging.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 flex flex-col bg-gray-50">
        {/* Chat Header */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                  <span className="text-white font-medium">
                    {selectedConversation.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                {selectedConversation.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                )}
              </div>
              <div>
                <h3 className="font-medium text-gray-900">{selectedConversation.name}</h3>
                <p className="text-sm text-gray-500">{selectedConversation.course}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <Phone className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <Video className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <Info className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.isFromMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.isFromMe 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-900 border border-gray-200'
              }`}>
                {message.messageType === 'file' ? (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Paperclip className="h-4 w-4" />
                      <span className="font-medium">{message.fileName}</span>
                    </div>
                    <p className="text-sm opacity-75">{message.fileSize}</p>
                  </div>
                ) : (
                  <p>{message.content}</p>
                )}
                
                <div className={`flex items-center justify-between mt-2 text-xs ${
                  message.isFromMe ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  <span>{new Date(message.timestamp).toLocaleTimeString()}</span>
                  {message.isFromMe && (
                    <span className="ml-2">
                      {message.status === 'sent' && <Clock className="h-3 w-3" />}
                      {message.status === 'delivered' && <CheckCircle className="h-3 w-3" />}
                      {message.status === 'read' && <Eye className="h-3 w-3" />}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="bg-white border-t border-gray-200 p-4">
          <div className="flex items-center space-x-2">
            <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
              <Paperclip className="h-5 w-5" />
            </button>
            <div className="flex-1 relative">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="Type a message..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
              <Smile className="h-5 w-5" />
            </button>
            <button
              onClick={handleSendMessage}
              disabled={!newMessage.trim()}
              className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const ChatbotContent = () => (
    <div className="flex-1 flex flex-col bg-gray-50">
      {/* Chatbot Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center">
            <Bot className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900">HEC TCHAD Assistant</h3>
            <p className="text-sm text-green-600">● Online - Ready to help</p>
          </div>
        </div>
      </div>

      {/* Chatbot Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {chatbotMessages.map((message) => (
          <div key={message.id} className={`flex ${message.isFromBot ? 'justify-start' : 'justify-end'}`}>
            <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
              message.isFromBot
                ? 'bg-white text-gray-900 border border-gray-200'
                : 'bg-blue-600 text-white'
            }`}>
              <p>{message.content}</p>
              
              {message.quickReplies && (
                <div className="mt-3 space-y-2">
                  {message.quickReplies.map((reply, index) => (
                    <button
                      key={index}
                      onClick={() => handleQuickReply(reply)}
                      className="block w-full text-left px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}
              
              <div className="text-xs text-gray-500 mt-2">
                {new Date(message.timestamp).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}
        
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white text-gray-900 border border-gray-200 px-4 py-2 rounded-lg">
              <div className="flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={chatbotEndRef} />
      </div>

      {/* Quick Actions */}
      <div className="bg-white border-t border-gray-200 p-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-4">
          {[
            { label: 'My Grades', icon: GraduationCap, query: 'check my grades' },
            { label: 'Payments', icon: CreditCard, query: 'payment information' },
            { label: 'Schedule', icon: Calendar, query: 'course schedule' },
            { label: 'Assignments', icon: FileText, query: 'assignment deadlines' }
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => handleQuickReply(action.query)}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <action.icon className="h-4 w-4" />
              {action.label}
            </button>
          ))}
        </div>

        {/* Chatbot Input */}
        <div className="flex items-center space-x-2">
          <div className="flex-1 relative">
            <input
              type="text"
              value={chatbotInput}
              onChange={(e) => setChatbotInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleChatbotMessage()}
              placeholder="Ask me anything..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleChatbotMessage}
            disabled={!chatbotInput.trim() || isTyping}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchMessageData}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)]">
      {/* Tab Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('messages')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'messages'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              Messages
              {conversations.reduce((sum, conv) => sum + conv.unreadCount, 0) > 0 && (
                <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                  {conversations.reduce((sum, conv) => sum + conv.unreadCount, 0)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('chatbot')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                activeTab === 'chatbot'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Bot className="h-4 w-4" />
              AI Assistant
              <span className="bg-green-500 text-white text-xs rounded-full px-2 py-1">
                24/7
              </span>
            </button>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={fetchMessageData}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex h-full">
        {activeTab === 'messages' ? (
          <>
            <ConversationList />
            <MessageContent />
          </>
        ) : (
          <ChatbotContent />
        )}
      </div>
    </div>
  );
};

export default StudentMessages;