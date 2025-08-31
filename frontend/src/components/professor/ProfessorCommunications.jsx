import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Send, 
  Search, 
  Filter,
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Smile,
  Bell,
  BellOff,
  Star,
  Archive,
  Trash2,
  Download,
  Upload,
  Users,
  User,
  Shield,
  Clock,
  CheckCircle,
  Circle,
  Plus,
  X,
  Edit,
  Eye,
  AlertCircle,
  Info,
  HelpCircle,
  BookOpen,
  Calendar,
  FileText,
  Image,
  Mic,
  MicOff
} from 'lucide-react';

const ProfessorCommunications = () => {
  const [activeTab, setActiveTab] = useState('messages'); // 'messages', 'chatboard', 'notifications'
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messageFilter, setMessageFilter] = useState('all'); // 'all', 'unread', 'admin', 'students', 'starred'
  const [newMessage, setNewMessage] = useState('');
  const [showNewMessageModal, setShowNewMessageModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [chatboardQueries, setChatboardQueries] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  // Fetch communications data
  const fetchCommunicationsData = async () => {
    try {
      setLoading(true);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mock API response - Replace with actual API calls
      const mockConversations = [
        {
          id: 1,
          type: 'admin',
          participant: {
            name: 'Dr. Ahmed Hassan',
            role: 'Academic Director',
            avatar: null,
            status: 'online',
            email: 'ahmed.hassan@hec-tchad.edu'
          },
          lastMessage: {
            content: 'Please submit your semester evaluation reports by Friday.',
            timestamp: '2024-01-22T10:30:00Z',
            sender: 'admin',
            read: false
          },
          unreadCount: 2,
          starred: true,
          messages: [
            {
              id: 1,
              content: 'Good morning! Hope you\'re having a great week.',
              timestamp: '2024-01-22T09:00:00Z',
              sender: 'admin',
              read: true,
              type: 'text'
            },
            {
              id: 2,
              content: 'Thank you! Yes, classes are going well this semester.',
              timestamp: '2024-01-22T09:15:00Z',
              sender: 'professor',
              read: true,
              type: 'text'
            },
            {
              id: 3,
              content: 'Please submit your semester evaluation reports by Friday.',
              timestamp: '2024-01-22T10:30:00Z',
              sender: 'admin',
              read: false,
              type: 'text'
            }
          ]
        },
        {
          id: 2,
          type: 'student',
          participant: {
            name: 'John Doe',
            role: 'Student - CS401',
            avatar: null,
            status: 'offline',
            email: 'john.doe@student.hec-tchad.edu',
            studentId: '00101'
          },
          lastMessage: {
            content: 'Thank you for the clarification on the database assignment!',
            timestamp: '2024-01-22T08:45:00Z',
            sender: 'student',
            read: true
          },
          unreadCount: 0,
          starred: false,
          messages: [
            {
              id: 1,
              content: 'Hello Professor, I have a question about the database project requirements.',
              timestamp: '2024-01-22T08:00:00Z',
              sender: 'student',
              read: true,
              type: 'text'
            },
            {
              id: 2,
              content: 'Hi John! Sure, what specific part would you like me to clarify?',
              timestamp: '2024-01-22T08:15:00Z',
              sender: 'professor',
              read: true,
              type: 'text'
            },
            {
              id: 3,
              content: 'I\'m confused about the normalization requirements for the third normal form.',
              timestamp: '2024-01-22T08:20:00Z',
              sender: 'student',
              read: true,
              type: 'text'
            },
            {
              id: 4,
              content: 'Great question! Let me explain: Third normal form requires that every non-prime attribute is fully functionally dependent on the primary key.',
              timestamp: '2024-01-22T08:30:00Z',
              sender: 'professor',
              read: true,
              type: 'text'
            },
            {
              id: 5,
              content: 'Thank you for the clarification on the database assignment!',
              timestamp: '2024-01-22T08:45:00Z',
              sender: 'student',
              read: true,
              type: 'text'
            }
          ]
        },
        {
          id: 3,
          type: 'student',
          participant: {
            name: 'Jane Smith',
            role: 'Student - CS301',
            avatar: null,
            status: 'online',
            email: 'jane.smith@student.hec-tchad.edu',
            studentId: '00102'
          },
          lastMessage: {
            content: 'Could we schedule a meeting to discuss my project proposal?',
            timestamp: '2024-01-21T16:20:00Z',
            sender: 'student',
            read: false
          },
          unreadCount: 1,
          starred: false,
          messages: [
            {
              id: 1,
              content: 'Good afternoon Professor! I hope you\'re well.',
              timestamp: '2024-01-21T16:00:00Z',
              sender: 'student',
              read: true,
              type: 'text'
            },
            {
              id: 2,
              content: 'Hello Jane! Yes, thank you. How can I help you today?',
              timestamp: '2024-01-21T16:10:00Z',
              sender: 'professor',
              read: true,
              type: 'text'
            },
            {
              id: 3,
              content: 'Could we schedule a meeting to discuss my project proposal?',
              timestamp: '2024-01-21T16:20:00Z',
              sender: 'student',
              read: false,
              type: 'text'
            }
          ]
        },
        {
          id: 4,
          type: 'admin',
          participant: {
            name: 'IT Support Team',
            role: 'Technical Support',
            avatar: null,
            status: 'online',
            email: 'support@hec-tchad.edu'
          },
          lastMessage: {
            content: 'Your classroom projector has been repaired and is ready for use.',
            timestamp: '2024-01-21T14:30:00Z',
            sender: 'admin',
            read: true
          },
          unreadCount: 0,
          starred: false,
          messages: [
            {
              id: 1,
              content: 'We received your maintenance request for the classroom projector.',
              timestamp: '2024-01-21T10:00:00Z',
              sender: 'admin',
              read: true,
              type: 'text'
            },
            {
              id: 2,
              content: 'Thank you for the quick response!',
              timestamp: '2024-01-21T10:15:00Z',
              sender: 'professor',
              read: true,
              type: 'text'
            },
            {
              id: 3,
              content: 'Your classroom projector has been repaired and is ready for use.',
              timestamp: '2024-01-21T14:30:00Z',
              sender: 'admin',
              read: true,
              type: 'text'
            }
          ]
        }
      ];

      const mockNotifications = [
        {
          id: 1,
          type: 'message',
          title: 'New message from Dr. Ahmed Hassan',
          content: 'Please submit your semester evaluation reports by Friday.',
          timestamp: '2024-01-22T10:30:00Z',
          read: false,
          priority: 'high'
        },
        {
          id: 2,
          type: 'announcement',
          title: 'Faculty Meeting Reminder',
          content: 'Monthly faculty meeting scheduled for tomorrow at 2 PM.',
          timestamp: '2024-01-22T09:00:00Z',
          read: false,
          priority: 'medium'
        },
        {
          id: 3,
          type: 'system',
          title: 'Grade Submission Deadline',
          content: 'Midterm grades are due by end of this week.',
          timestamp: '2024-01-21T18:00:00Z',
          read: true,
          priority: 'high'
        },
        {
          id: 4,
          type: 'message',
          title: 'New student inquiry',
          content: 'Jane Smith has a question about her project proposal.',
          timestamp: '2024-01-21T16:20:00Z',
          read: true,
          priority: 'low'
        }
      ];

      const mockChatboardQueries = [
        {
          id: 1,
          category: 'Academic',
          title: 'How to submit assignments online?',
          question: 'I\'m having trouble uploading my assignment to the portal. Can someone help?',
          author: 'Student Anonymous',
          timestamp: '2024-01-22T11:00:00Z',
          status: 'open',
          responses: [
            {
              id: 1,
              author: 'Prof. Sarah Ahmed',
              content: 'You can upload assignments through the course portal. Make sure your file is in PDF format and under 10MB.',
              timestamp: '2024-01-22T11:15:00Z',
              helpful: 5,
              role: 'professor'
            }
          ],
          tags: ['assignment', 'upload', 'portal'],
          views: 15,
          upvotes: 3
        },
        {
          id: 2,
          category: 'Technical',
          title: 'Campus WiFi connection issues',
          question: 'The WiFi in the library keeps disconnecting. Is this a known issue?',
          author: 'Student User',
          timestamp: '2024-01-22T09:30:00Z',
          status: 'answered',
          responses: [
            {
              id: 1,
              author: 'IT Support',
              content: 'We\'re aware of intermittent connectivity issues in the library. Our team is working on a fix.',
              timestamp: '2024-01-22T10:00:00Z',
              helpful: 8,
              role: 'admin'
            },
            {
              id: 2,
              author: 'Prof. Ahmed Hassan',
              content: 'In the meantime, you can use the study rooms on the second floor which have more stable connection.',
              timestamp: '2024-01-22T10:30:00Z',
              helpful: 3,
              role: 'professor'
            }
          ],
          tags: ['wifi', 'library', 'connectivity'],
          views: 32,
          upvotes: 8
        },
        {
          id: 3,
          category: 'Course',
          title: 'Database course prerequisites',
          question: 'What are the prerequisites for the Advanced Database Systems course?',
          author: 'Prospective Student',
          timestamp: '2024-01-21T15:45:00Z',
          status: 'open',
          responses: [],
          tags: ['database', 'prerequisites', 'course'],
          views: 7,
          upvotes: 1
        }
      ];

      setConversations(mockConversations);
      setNotifications(mockNotifications);
      setChatboardQueries(mockChatboardQueries);
      
    } catch (err) {
      setError(err.message || 'Failed to fetch communications data');
      console.error('Error fetching communications data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommunicationsData();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [selectedConversation]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Filter conversations based on search and filter
  const filteredConversations = conversations.filter(conv => {
    const matchesSearch = !searchQuery || 
      conv.participant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.lastMessage.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesFilter = messageFilter === 'all' || 
      (messageFilter === 'unread' && conv.unreadCount > 0) ||
      (messageFilter === 'admin' && conv.type === 'admin') ||
      (messageFilter === 'students' && conv.type === 'student') ||
      (messageFilter === 'starred' && conv.starred);
    
    return matchesSearch && matchesFilter;
  });

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedConversation) return;

    const newMsg = {
      id: Date.now(),
      content: newMessage,
      timestamp: new Date().toISOString(),
      sender: 'professor',
      read: true,
      type: 'text'
    };

    setConversations(prev => prev.map(conv => 
      conv.id === selectedConversation.id 
        ? {
            ...conv,
            messages: [...conv.messages, newMsg],
            lastMessage: {
              content: newMessage,
              timestamp: newMsg.timestamp,
              sender: 'professor',
              read: true
            }
          }
        : conv
    ));

    setSelectedConversation(prev => ({
      ...prev,
      messages: [...prev.messages, newMsg]
    }));

    setNewMessage('');
    setTimeout(scrollToBottom, 100);
  };

  const handleFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Handle file upload logic here
      console.log('File selected:', file.name);
      // You would typically upload the file to your server here
    }
  };

  const toggleStarConversation = (convId) => {
    setConversations(prev => prev.map(conv =>
      conv.id === convId ? { ...conv, starred: !conv.starred } : conv
    ));
  };

  const markAsRead = (convId) => {
    setConversations(prev => prev.map(conv =>
      conv.id === convId ? { ...conv, unreadCount: 0 } : conv
    ));
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleChatboardResponse = (queryId, response) => {
    const newResponse = {
      id: Date.now(),
      author: 'Prof. Sarah Ahmed', // Current professor name
      content: response,
      timestamp: new Date().toISOString(),
      helpful: 0,
      role: 'professor'
    };

    setChatboardQueries(prev => prev.map(query =>
      query.id === queryId
        ? {
            ...query,
            responses: [...query.responses, newResponse],
            status: 'answered'
          }
        : query
    ));
  };

  // Loading state
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading communications...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6 flex items-center justify-center py-12">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
          <p className="text-red-600 mb-4">{error}</p>
          <button 
            onClick={fetchCommunicationsData}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Communications</h1>
        <p className="text-gray-600">Manage messages, notifications, and community discussions</p>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'messages', label: 'Messages', icon: MessageSquare, count: conversations.reduce((sum, conv) => sum + conv.unreadCount, 0) },
              { id: 'chatboard', label: 'Community Q&A', icon: HelpCircle, count: chatboardQueries.filter(q => q.status === 'open').length },
              { id: 'notifications', label: 'Notifications', icon: Bell, count: notifications.filter(n => !n.read).length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors relative ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <tab.icon size={16} />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {tab.count}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Messages Tab */}
      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
          {/* Conversations List */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
            {/* Search and Filter */}
            <div className="p-4 border-b border-gray-200">
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div className="flex items-center justify-between">
                <select
                  value={messageFilter}
                  onChange={(e) => setMessageFilter(e.target.value)}
                  className="text-sm border border-gray-300 rounded-lg px-3 py-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">All Messages</option>
                  <option value="unread">Unread</option>
                  <option value="admin">From Admin</option>
                  <option value="students">From Students</option>
                  <option value="starred">Starred</option>
                </select>
                
                <button
                  onClick={() => setShowNewMessageModal(true)}
                  className="text-sm bg-blue-600 text-white px-3 py-1 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Conversations */}
            <div className="flex-1 overflow-y-auto">
              {filteredConversations.map((conversation) => (
                <div
                  key={conversation.id}
                  onClick={() => {
                    setSelectedConversation(conversation);
                    markAsRead(conversation.id);
                  }}
                  className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${
                    selectedConversation?.id === conversation.id ? 'bg-blue-50 border-blue-200' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                        conversation.type === 'admin' ? 'bg-purple-500' : 'bg-blue-500'
                      }`}>
                        {conversation.type === 'admin' ? (
                          <Shield size={16} />
                        ) : (
                          conversation.participant.name.split(' ').map(n => n[0]).join('')
                        )}
                      </div>
                      {conversation.participant.status === 'online' && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="text-sm font-medium text-gray-900 truncate">
                          {conversation.participant.name}
                        </h3>
                        <div className="flex items-center gap-1">
                          {conversation.starred && (
                            <Star className="text-yellow-400 fill-current" size={12} />
                          )}
                          <span className="text-xs text-gray-500">
                            {formatTime(conversation.lastMessage.timestamp)}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-600 mb-1">{conversation.participant.role}</p>
                      <p className="text-sm text-gray-800 truncate">{conversation.lastMessage.content}</p>
                      
                      {conversation.unreadCount > 0 && (
                        <div className="flex justify-end mt-1">
                          <span className="bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                            {conversation.unreadCount}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Chat Area */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-sm border border-gray-200 flex flex-col">
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                          selectedConversation.type === 'admin' ? 'bg-purple-500' : 'bg-blue-500'
                        }`}>
                          {selectedConversation.type === 'admin' ? (
                            <Shield size={16} />
                          ) : (
                            selectedConversation.participant.name.split(' ').map(n => n[0]).join('')
                          )}
                        </div>
                        {selectedConversation.participant.status === 'online' && (
                          <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 border-2 border-white rounded-full"></div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{selectedConversation.participant.name}</h3>
                        <p className="text-sm text-gray-600">{selectedConversation.participant.role}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleStarConversation(selectedConversation.id)}
                        className={`p-2 rounded-lg hover:bg-gray-100 transition-colors ${
                          selectedConversation.starred ? 'text-yellow-500' : 'text-gray-400'
                        }`}
                      >
                        <Star size={16} className={selectedConversation.starred ? 'fill-current' : ''} />
                      </button>
                      <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors">
                        <Phone size={16} />
                      </button>
                      <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors">
                        <Video size={16} />
                      </button>
                      <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors">
                        <MoreVertical size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {selectedConversation.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender === 'professor' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.sender === 'professor'
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-100 text-gray-900'
                      }`}>
                        <p className="text-sm">{message.content}</p>
                        <div className={`flex items-center gap-1 mt-1 ${
                          message.sender === 'professor' ? 'justify-end' : 'justify-start'
                        }`}>
                          <span className={`text-xs ${
                            message.sender === 'professor' ? 'text-blue-100' : 'text-gray-500'
                          }`}>
                            {formatTime(message.timestamp)}
                          </span>
                          {message.sender === 'professor' && (
                            <CheckCircle size={12} className="text-blue-100" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <div className="p-4 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleFileUpload}
                      className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Paperclip size={20} />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*,video/*,.pdf,.doc,.docx"
                    />
                    
                    <div className="flex-1 relative">
                      <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type your message..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    
                    <button
                      onClick={() => setIsRecording(!isRecording)}
                      className={`p-2 transition-colors ${
                        isRecording ? 'text-red-500 hover:text-red-600' : 'text-gray-400 hover:text-gray-600'
                      }`}
                    >
                      {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    
                    <button
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                      className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No conversation selected</h3>
                  <p className="text-gray-600">Choose a conversation from the sidebar to start messaging</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chatboard Tab */}
      {activeTab === 'chatboard' && (
        <div className="space-y-6">
          {/* Chatboard Header */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Community Q&A Board</h2>
                <p className="text-gray-600">Help students with common questions and share knowledge</p>
              </div>
              <button className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                <Plus size={16} />
                Ask Question
              </button>
            </div>
            
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search questions..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
                />
              </div>
              
              <select className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="all">All Categories</option>
                <option value="academic">Academic</option>
                <option value="technical">Technical</option>
                <option value="course">Course Related</option>
                <option value="general">General</option>
              </select>
              
              <select className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="answered">Answered</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          {/* Questions List */}
          <div className="space-y-4">
            {chatboardQueries.map((query) => (
              <ChatboardQuestion 
                key={query.id} 
                query={query} 
                onResponse={handleChatboardResponse}
              />
            ))}
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="space-y-6">
          {/* Notifications Header */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Notifications</h2>
                <p className="text-gray-600">Stay updated with important announcements and messages</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                  <CheckCircle size={16} />
                  Mark All Read
                </button>
                <button className="flex items-center gap-2 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                  <Bell size={16} />
                  Settings
                </button>
              </div>
            </div>
          </div>

          {/* Notifications List */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            <div className="divide-y divide-gray-200">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-6 hover:bg-gray-50 transition-colors ${
                    !notification.read ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg ${
                      notification.type === 'message' ? 'bg-blue-100 text-blue-600' :
                      notification.type === 'announcement' ? 'bg-green-100 text-green-600' :
                      'bg-gray-100 text-gray-600'
                    }`}>
                      {notification.type === 'message' ? <MessageSquare size={20} /> :
                       notification.type === 'announcement' ? <Bell size={20} /> :
                       <Info size={20} />}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className={`font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                          {notification.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            notification.priority === 'high' ? 'bg-red-100 text-red-800' :
                            notification.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {notification.priority}
                          </span>
                          <span className="text-sm text-gray-500">
                            {formatTime(notification.timestamp)}
                          </span>
                        </div>
                      </div>
                      <p className="text-gray-600">{notification.content}</p>
                      
                      {!notification.read && (
                        <div className="mt-2">
                          <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                            Mark as Read
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* New Message Modal */}
      {showNewMessageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">New Message</h3>
              <button
                onClick={() => setShowNewMessageModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">To:</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                  <option value="">Select recipient...</option>
                  <option value="admin">Administration</option>
                  <option value="support">IT Support</option>
                  <option value="student">Student (by ID)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Subject:</label>
                <input
                  type="text"
                  placeholder="Enter subject..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message:</label>
                <textarea
                  rows={4}
                  placeholder="Type your message..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                ></textarea>
              </div>
            </div>
            
            <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowNewMessageModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowNewMessageModal(false)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Chatboard Question Component
const ChatboardQuestion = ({ query, onResponse }) => {
  const [showResponseForm, setShowResponseForm] = useState(false);
  const [responseText, setResponseText] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);

  const handleSubmitResponse = () => {
    if (responseText.trim()) {
      onResponse(query.id, responseText);
      setResponseText('');
      setShowResponseForm(false);
    }
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {/* Question Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <span className={`px-2 py-1 text-xs rounded-full ${
              query.category === 'Academic' ? 'bg-blue-100 text-blue-800' :
              query.category === 'Technical' ? 'bg-green-100 text-green-800' :
              query.category === 'Course' ? 'bg-purple-100 text-purple-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {query.category}
            </span>
            <span className={`px-2 py-1 text-xs rounded-full ${
              query.status === 'open' ? 'bg-yellow-100 text-yellow-800' :
              query.status === 'answered' ? 'bg-green-100 text-green-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {query.status}
            </span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">{query.title}</h3>
          <p className="text-gray-600 mb-3">{query.question}</p>
          
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>by {query.author}</span>
            <span>•</span>
            <span>{formatTime(query.timestamp)}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Eye size={14} />
              {query.views} views
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <TrendingUp size={14} />
              {query.upvotes} upvotes
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <Eye size={16} />
          </button>
          <button className="text-gray-400 hover:text-gray-600 transition-colors">
            <Star size={16} />
          </button>
        </div>
      </div>

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {query.tags.map((tag, index) => (
          <span
            key={index}
            className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full"
          >
            #{tag}
          </span>
        ))}
      </div>

      {/* Responses */}
      {(isExpanded || query.responses.length > 0) && (
        <div className="border-t border-gray-200 pt-4">
          <h4 className="font-medium text-gray-900 mb-3">
            Responses ({query.responses.length})
          </h4>
          
          <div className="space-y-4">
            {query.responses.map((response) => (
              <div key={response.id} className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium ${
                      response.role === 'professor' ? 'bg-blue-500' : 
                      response.role === 'admin' ? 'bg-purple-500' : 
                      'bg-gray-500'
                    }`}>
                      {response.role === 'professor' ? <BookOpen size={14} /> :
                       response.role === 'admin' ? <Shield size={14} /> :
                       <User size={14} />}
                    </div>
                    <span className="font-medium text-gray-900">{response.author}</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      response.role === 'professor' ? 'bg-blue-100 text-blue-800' :
                      response.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {response.role}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">{formatTime(response.timestamp)}</span>
                </div>
                
                <p className="text-gray-700 mb-2">{response.content}</p>
                
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <button className="flex items-center gap-1 hover:text-green-600 transition-colors">
                    <TrendingUp size={14} />
                    Helpful ({response.helpful})
                  </button>
                  <button className="hover:text-blue-600 transition-colors">Reply</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Response Form */}
      <div className="border-t border-gray-200 pt-4 mt-4">
        {!showResponseForm ? (
          <button
            onClick={() => setShowResponseForm(true)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            <MessageSquare size={16} />
            Add Response
          </button>
        ) : (
          <div className="space-y-3">
            <textarea
              value={responseText}
              onChange={(e) => setResponseText(e.target.value)}
              placeholder="Share your knowledge and help the community..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setShowResponseForm(false);
                  setResponseText('');
                }}
                className="px-3 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitResponse}
                disabled={!responseText.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Post Response
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfessorCommunications;