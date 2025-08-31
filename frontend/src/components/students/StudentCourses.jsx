import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Users,
  MapPin,
  Star,
  Download,
  Eye,
  Plus,
  Search,
  Filter,
  BookMarked,
  PlayCircle,
  FileText,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  DollarSign
} from 'lucide-react';
import { studentApi } from '../../api/students.api';

const StudentCourses = () => {
  const [activeTab, setActiveTab] = useState('enrolled');
  const [courses, setCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('current');
  const [actionLoading, setActionLoading] = useState(null);

  // Fetch courses data based on active tab
  const fetchCoursesData = async () => {
    try {
      setLoading(true);
      setError(null);

      if (activeTab === 'enrolled') {
        const enrolledData = await studentApi.getEnrolledCourses();
        setCourses(enrolledData);
      } else if (activeTab === 'available') {
        const availableData = await studentApi.getAvailableCourses();
        setAvailableCourses(availableData);
      } else if (activeTab === 'recommendations') {
        const recommendationsData = await studentApi.getCourseRecommendations();
        setRecommendations(recommendationsData);
      }
    } catch (err) {
      setError('Failed to fetch courses. Please try again.');
      console.error('Error fetching courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoursesData();
  }, [activeTab, selectedSemester]);

  const handleEnrollCourse = async (courseId) => {
    try {
      setActionLoading(courseId);
      const response = await studentApi.enrollInCourse(courseId);
      
      if (response.success) {
        alert(` ${response.message}`);
        
        // Move course from available/recommendations to enrolled
        const courseToEnroll = availableCourses.find(c => c.id === courseId) || 
                             recommendations.find(c => c.id === courseId);
        
        if (courseToEnroll) {
          const enrolledCourse = {
            ...courseToEnroll,
            progress: 0,
            grade: 'N/A',
            status: 'ENROLLED',
            assignments: 0,
            completedAssignments: 0,
            nextClass: new Date().toISOString(),
            enrollment_date: new Date().toISOString()
          };
          
          setCourses(prev => [...prev, enrolledCourse]);
          setAvailableCourses(prev => prev.filter(c => c.id !== courseId));
          setRecommendations(prev => prev.filter(c => c.id !== courseId));
        }
        
        // Refresh data if we're on enrolled tab
        if (activeTab === 'enrolled') {
          await fetchCoursesData();
        }
      } else {
        alert(` ${response.message || 'Failed to enroll in course'}`);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 
                          err.response?.data?.error || 
                          'Failed to enroll in course. Please try again.';
      alert(` Error: ${errorMessage}`);
      console.error('Enrollment error:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDropCourse = async (courseId) => {
    if (window.confirm(' Are you sure you want to drop this course? This action cannot be undone.')) {
      try {
        setActionLoading(courseId);
        const response = await studentApi.dropCourse(courseId);
        
        if (response.success) {
          alert(` ${response.message}`);
          setCourses(prev => prev.filter(c => c.id !== courseId));
        } else {
          alert(` ${response.message || 'Failed to drop course'}`);
        }
      } catch (err) {
        const errorMessage = err.response?.data?.message || 
                            err.response?.data?.error || 
                            'Failed to drop course. Please try again.';
        alert(` Error: ${errorMessage}`);
        console.error('Drop course error:', err);
      } finally {
        setActionLoading(null);
      }
    }
  };

  const filteredCourses = (courseList) => {
    return courseList.filter(course =>
      course.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.professor?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'TBA';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return 'TBA';
    }
  };

  const formatCurrency = (amount) => {
    if (!amount) return 'Free';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status?.toUpperCase()) {
      case 'ENROLLED':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-800';
      case 'DROPPED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const EnrolledCourseCard = ({ course }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
              {course.code}
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(course.status)}`}>
              {course.status}
            </span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{course.name}</h3>
          <p className="text-sm text-gray-600">{course.professor} • {course.credits} Credits</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900">{course.grade || 'N/A'}</div>
          <div className="text-sm text-gray-500">Current Grade</div>
        </div>
      </div>

      {course.progress !== undefined && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>Course Progress</span>
            <span>{course.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${course.progress}%` }}
            ></div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.schedule || 'TBA'}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.room || 'TBA'}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <FileText className="h-4 w-4 mr-2 flex-shrink-0" />
          <span>{course.completedAssignments || 0}/{course.assignments || 0} Assignments</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <BookMarked className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.semester || 'Current'}</span>
        </div>
      </div>

      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{course.description}</p>

      <div className="flex gap-2">
        <button className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2">
          <Eye className="h-4 w-4" />
          View Course
        </button>
        <button className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2">
          <Download className="h-4 w-4" />
          Materials
        </button>
        <button 
          onClick={() => handleDropCourse(course.id)}
          disabled={actionLoading === course.id}
          className="bg-red-100 text-red-700 py-2 px-4 rounded-lg hover:bg-red-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {actionLoading === course.id ? 'Dropping...' : 'Drop'}
        </button>
      </div>
    </div>
  );

  const AvailableCourseCard = ({ course }) => (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-sm font-semibold text-green-600 bg-green-50 px-2 py-1 rounded">
              {course.code}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">
              {course.difficulty || 'Intermediate'}
            </span>
            {course.tuition_fee && (
              <span className="text-xs px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                {formatCurrency(course.tuition_fee)}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{course.name}</h3>
          <p className="text-sm text-gray-600">{course.professor} • {course.credits} Credits</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-500 fill-current" />
            <span className="text-sm font-medium">{course.rating || '4.5'}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.schedule || 'TBA'}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.room || 'TBA'}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <Users className="h-4 w-4 mr-2 flex-shrink-0" />
          <span>{course.enrolled || 0}/{course.capacity || 30} Students</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <BookMarked className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.semester || 'Spring 2024'}</span>
        </div>
      </div>

      {course.prerequisites && course.prerequisites.length > 0 && (
        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-2">Prerequisites:</p>
          <div className="flex gap-2 flex-wrap">
            {course.prerequisites.map((prereq, index) => (
              <span key={index} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                {prereq}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="text-sm text-gray-600 mb-4 line-clamp-3">{course.description}</p>

      {/* Capacity indicator */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
          <span>Enrollment</span>
          <span>{course.enrolled || 0}/{course.capacity || 30}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              ((course.enrolled || 0) / (course.capacity || 30)) > 0.8 ? 'bg-red-500' : 'bg-green-500'
            }`}
            style={{ width: `${Math.min(((course.enrolled || 0) / (course.capacity || 30)) * 100, 100)}%` }}
          ></div>
        </div>
      </div>

      <div className="flex gap-2">
        <button 
          onClick={() => handleEnrollCourse(course.id)}
          disabled={actionLoading === course.id || course.enrolled >= course.capacity}
          className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {actionLoading === course.id ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Enrolling...
            </>
          ) : course.enrolled >= course.capacity ? (
            <>
              <AlertCircle className="h-4 w-4" />
              Full
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Enroll Now
            </>
          )}
        </button>
        <button className="bg-gray-100 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2">
          <Eye className="h-4 w-4" />
          Preview
        </button>
      </div>
    </div>
  );

  const RecommendationCard = ({ course }) => (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl shadow-sm border border-blue-100 p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-sm font-semibold text-purple-600 bg-purple-100 px-2 py-1 rounded">
              {course.code}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-800">
              {course.matchScore || 95}% Match
            </span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">{course.name}</h3>
          <p className="text-sm text-gray-600">{course.professor} • {course.credits} Credits</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-500 fill-current" />
            <span className="text-sm font-medium">{course.rating || '4.5'}</span>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
        <div className="flex items-start gap-2">
          <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">AI</span>
          </div>
          <p className="text-sm text-blue-800">{course.reason}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <Calendar className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.schedule || 'TBA'}</span>
        </div>
        <div className="flex items-center text-sm text-gray-600">
          <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
          <span className="truncate">{course.room || 'TBA'}</span>
        </div>
        {course.prerequisites && course.prerequisites.length > 0 && (
          <>
            <div className="col-span-2">
              <p className="text-sm text-gray-600 mb-1">Prerequisites:</p>
              <div className="flex gap-1 flex-wrap">
                {course.prerequisites.map((prereq, index) => (
                  <span key={index} className="text-xs bg-white text-gray-700 px-2 py-1 rounded border">
                    {prereq}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <p className="text-sm text-gray-600 mb-4 line-clamp-3">{course.description}</p>

      <div className="flex gap-2">
        <button 
          onClick={() => handleEnrollCourse(course.id)}
          disabled={actionLoading === course.id}
          className="flex-1 bg-purple-600 text-white py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {actionLoading === course.id ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Enrolling...
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Enroll in Recommended Course
            </>
          )}
        </button>
        <button className="bg-white text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors border border-gray-200">
          Learn More
        </button>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading courses...</p>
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
            onClick={fetchCoursesData}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
        <div className="flex gap-2">
          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="current">Current Semester</option>
            <option value="fall2024">Fall 2024</option>
            <option value="spring2024">Spring 2024</option>
            <option value="all">All Semesters</option>
          </select>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses, professors, or course codes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
          <Filter className="h-4 w-4" />
          Filter
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 overflow-x-auto">
        {[
          { id: 'enrolled', label: 'Enrolled Courses', icon: BookOpen, count: courses.length },
          { id: 'available', label: 'Available Courses', icon: Plus, count: availableCourses.length },
          { id: 'recommendations', label: 'AI Recommendations', icon: Star, count: recommendations.length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
            {tab.count > 0 && (
              <span className={`text-xs px-2 py-1 rounded-full ${
                activeTab === tab.id 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Course Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {activeTab === 'enrolled' && filteredCourses(courses).map((course) => (
          <EnrolledCourseCard key={course.id} course={course} />
        ))}
        
        {activeTab === 'available' && filteredCourses(availableCourses).map((course) => (
          <AvailableCourseCard key={course.id} course={course} />
        ))}
        
        {activeTab === 'recommendations' && filteredCourses(recommendations).map((course) => (
          <RecommendationCard key={course.id} course={course} />
        ))}
      </div>

      {/* Empty State */}
      {((activeTab === 'enrolled' && filteredCourses(courses).length === 0) ||
        (activeTab === 'available' && filteredCourses(availableCourses).length === 0) ||
        (activeTab === 'recommendations' && filteredCourses(recommendations).length === 0)) && (
        <div className="text-center py-12">
          <BookOpen className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {activeTab === 'enrolled' ? 'No enrolled courses' : 
             activeTab === 'available' ? 'No available courses' : 'No recommendations'}
          </h3>
          <p className="text-gray-600 mb-4">
            {activeTab === 'enrolled' ? 'You have not enrolled in any courses yet.' :
             activeTab === 'available' ? 'No courses available for enrollment at this time.' :
             'Check back later for personalized course recommendations.'}
          </p>
          {activeTab === 'available' && (
            <button 
              onClick={fetchCoursesData}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Refresh Courses
            </button>
          )}
        </div>
      )}
    </div>
  );
};
export default StudentCourses;