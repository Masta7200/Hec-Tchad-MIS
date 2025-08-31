import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  User,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  AlertCircle,
  Eye,
  Bell,
  Search
} from 'lucide-react';
import { toast } from 'react-toastify';
import { studentApi } from '../../api/students.api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const StudentSchedule = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('week'); // 'week', 'day', 'list'
  const [scheduleData, setScheduleData] = useState([]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Predefined colors for courses
  const courseColors = [
    '#3B82F6', // Blue
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#8B5CF6', // Purple
    '#EF4444', // Red
    '#EC4899', // Pink
    '#6B7280'  // Gray
  ];

  // Fetch real data from studentApi
  const fetchScheduleData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch enrolled courses (which include schedule details)
      const coursesResponse = await studentApi.getEnrolledCourses();
      const courses = Array.isArray(coursesResponse) ? coursesResponse : coursesResponse.courses || [];

      // Assign colors to courses and derive schedule
      const coloredCourses = courses.map((course, index) => ({
        id: course.id || course.course_id,
        code: course.code || course.course_code,
        name: course.name || course.course_name,
        professor: course.professor || course.instructor_name || 'Unknown',
        dayOfWeek: course.day_of_week || course.day || 1, // Default to Monday if missing
        startTime: course.start_time || '08:30',
        endTime: course.end_time || '11:30',
        room: course.room || 'TBD',
        building: course.building || 'TBD',
        type: course.type || 'Lecture',
        color: courseColors[index % courseColors.length],
        recurring: true,
        notes: course.notes || ''
      }));

      setEnrolledCourses(coloredCourses);
      setScheduleData(coloredCourses); // Use enrolled courses as schedule data
      toast.success('Schedule loaded successfully');
    } catch (err) {
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to fetch schedule data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScheduleData();
  }, [currentDate]); // Refetch when currentDate changes for consistency

  // Export to PDF
  const exportToPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text('Weekly Class Schedule', 14, 20);

      const tableData = scheduleData.map(item => [
        item.code || 'N/A',
        item.name || 'Unknown',
        item.professor,
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][item.dayOfWeek - 1],
        `${formatTime(item.startTime)} - ${formatTime(item.endTime)}`,
        `${item.room}, ${item.building}`,
        item.type
      ]);

      autoTable(doc, {
        startY: 30,
        head: [['Code', 'Course', 'Professor', 'Day', 'Time', 'Location', 'Type']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [59, 130, 246] },
        columnStyles: {
          0: { cellWidth: 20 },
          1: { cellWidth: 40 },
          2: { cellWidth: 30 },
          3: { cellWidth: 20 },
          4: { cellWidth: 30 },
          5: { cellWidth: 30 },
          6: { cellWidth: 20 }
        },
        margin: { top: 30 }
      });

      doc.setFontSize(10);
      doc.text(`Generated on ${new Date().toLocaleString()}`, 14, doc.internal.pageSize.height - 10);
      doc.save(`schedule_${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('Schedule exported to PDF');
    } catch (error) {
      console.error('PDF export failed:', error);
      toast.error('Failed to export schedule to PDF');
    }
  };

  const getDaysOfWeek = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const getClassesForDay = (dayOfWeek) => {
    return scheduleData.filter(item => {
      const matchesDay = item.dayOfWeek === dayOfWeek;
      const matchesCourse = selectedCourse === 'all' || item.code === selectedCourse;
      const matchesSearch = searchTerm === '' ||
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.professor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.room?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesDay && matchesCourse && matchesSearch;
    });
  };

  const formatTime = (time) => {
    if (!time) return 'TBD';
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const navigateWeek = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setDate(currentDate.getDate() + (direction * 7));
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const ClassCard = ({ classItem, isCompact = false }) => (
    <div
      className={`bg-white border-l-4 rounded-lg shadow-sm p-4 mb-3 hover:shadow-md transition-shadow ${isCompact ? 'p-3' : ''}`}
      style={{ borderLeftColor: classItem.color }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span
              className="text-xs font-semibold px-2 py-1 rounded text-white"
              style={{ backgroundColor: classItem.color }}
            >
              {classItem.code || 'N/A'}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-700">
              {classItem.type}
            </span>
          </div>
          <h3 className={`font-semibold text-gray-900 mb-1 ${isCompact ? 'text-sm' : 'text-base'}`}>
            {classItem.name || 'Unknown Course'}
          </h3>
          <div className="space-y-1">
            <div className="flex items-center text-sm text-gray-600">
              <User className="h-4 w-4 mr-2" />
              {classItem.professor}
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <Clock className="h-4 w-4 mr-2" />
              {formatTime(classItem.startTime)} - {formatTime(classItem.endTime)}
            </div>
            <div className="flex items-center text-sm text-gray-600">
              <MapPin className="h-4 w-4 mr-2" />
              {classItem.room}, {classItem.building}
            </div>
          </div>
          {classItem.notes && (
            <div className="mt-2 text-xs text-blue-600 bg-blue-50 p-2 rounded">
              💡 {classItem.notes}
            </div>
          )}
        </div>
        <div className="flex gap-1 ml-4">
          <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <Eye className="h-4 w-4" />
          </button>
          <button className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <Bell className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const WeekView = () => {
    const days = getDaysOfWeek();
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    return (
      <div className="grid grid-cols-7 gap-4">
        {days.map((date, index) => {
          const dayOfWeek = date.getDay() || 7;
          const classes = getClassesForDay(dayOfWeek);
          const isToday = date.toDateString() === new Date().toDateString();

          return (
            <div key={index} className="min-h-96">
              <div className={`text-center p-3 rounded-lg mb-4 ${isToday ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                <div className="font-semibold">{dayNames[index]}</div>
                <div className="text-sm">{date.getDate()}</div>
              </div>
              <div className="space-y-2">
                {classes.length > 0 ? (
                  classes.map((classItem) => (
                    <ClassCard key={classItem.id} classItem={classItem} isCompact={true} />
                  ))
                ) : (
                  <div className="text-center text-gray-400 py-8">
                    <Calendar className="h-8 w-8 mx-auto mb-2" />
                    <p className="text-sm">No classes</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const DayView = () => {
    const dayOfWeek = currentDate.getDay() || 7;
    const classes = getClassesForDay(dayOfWeek).sort((a, b) => a.startTime.localeCompare(b.startTime));

    return (
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </h2>
        </div>
        <div className="space-y-4">
          {classes.length > 0 ? (
            classes.map((classItem) => (
              <ClassCard key={classItem.id} classItem={classItem} />
            ))
          ) : (
            <div className="text-center text-gray-400 py-12">
              <Calendar className="h-12 w-12 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No classes scheduled</h3>
              <p>Enjoy your free day!</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const ListView = () => {
    const allClasses = scheduleData.filter(item => {
      const matchesCourse = selectedCourse === 'all' || item.code === selectedCourse;
      const matchesSearch = searchTerm === '' ||
        item.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.professor?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.room?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesCourse && matchesSearch;
    }).sort((a, b) => {
      if (a.dayOfWeek === b.dayOfWeek) {
        return a.startTime.localeCompare(b.startTime);
      }
      return a.dayOfWeek - b.dayOfWeek;
    });

    const dayNames = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    return (
      <div className="space-y-6">
        {[1, 2, 3, 4, 5, 6, 7].map(dayNum => {
          const dayClasses = allClasses.filter(c => c.dayOfWeek === dayNum);

          if (dayClasses.length === 0) return null;

          return (
            <div key={dayNum}>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">{dayNames[dayNum]}</h3>
              <div className="space-y-3">
                {dayClasses.map((classItem) => (
                  <ClassCard key={classItem.id} classItem={classItem} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading schedule...</p>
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
            onClick={fetchScheduleData}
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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Class Schedule</h1>
        <div className="flex gap-2">
          <button
            onClick={fetchScheduleData}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Export to PDF
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search courses, professors, or rooms..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <select
          value={selectedCourse}
          onChange={(e) => setSelectedCourse(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Courses</option>
          {enrolledCourses.map((course) => (
            <option key={course.id} value={course.code}>
              {course.code} - {course.name}
            </option>
          ))}
        </select>

        <div className="flex rounded-lg border border-gray-300 overflow-hidden">
          <button
            onClick={() => setViewMode('day')}
            className={`px-3 py-2 text-sm font-medium ${viewMode === 'day' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            Day
          </button>
          <button
            onClick={() => setViewMode('week')}
            className={`px-3 py-2 text-sm font-medium ${viewMode === 'week' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            Week
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-2 text-sm font-medium ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            List
          </button>
        </div>
      </div>

      {(viewMode === 'day' || viewMode === 'week') && (
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigateWeek(-1)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous {viewMode === 'week' ? 'Week' : 'Day'}
          </button>

          <div className="text-center">
            <h2 className="text-xl font-semibold text-gray-900">
              {viewMode === 'week'
                ? `Week of ${getDaysOfWeek()[0].toLocaleDateString()}`
                : currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
            <button
              onClick={goToToday}
              className="text-sm text-blue-600 hover:text-blue-800 mt-1"
            >
              Go to Today
            </button>
          </div>

          <button
            onClick={() => navigateWeek(1)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
          >
            Next {viewMode === 'week' ? 'Week' : 'Day'}
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        {viewMode === 'week' && <WeekView />}
        {viewMode === 'day' && <DayView />}
        {viewMode === 'list' && <ListView />}
      </div>

      <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Enrolled Courses</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {enrolledCourses.length > 0 ? (
            enrolledCourses.map((course) => (
              <div key={course.id} className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: course.color }}
                ></div>
                <div>
                  <div className="font-medium text-gray-900">{course.code}</div>
                  <div className="text-sm text-gray-600">{course.name}</div>
                  <div className="text-xs text-gray-500">{course.professor}</div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-4 text-center text-gray-500">
              <BookOpen className="h-8 w-8 mx-auto mb-2" />
              <p>No enrolled courses found.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentSchedule;