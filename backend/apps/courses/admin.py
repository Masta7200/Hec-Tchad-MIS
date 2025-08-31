from django.contrib import admin
from .models import Course, CourseSchedule, CourseEnrollment


class CourseScheduleInline(admin.TabularInline):
    model = CourseSchedule
    extra = 1


@admin.register(Course)
class CourseAdmin(admin.ModelAdmin):
    list_display = (
        'course_code', 'course_name', 'department', 'professor',
        'enrolled_students', 'max_students', 'status', 'rating'
    )
    list_filter = ('department', 'status', 'semester', 'is_online')
    search_fields = ('course_code', 'course_name', 'professor__first_name', 'professor__last_name')
    ordering = ('-created_at',)
    inlines = [CourseScheduleInline]
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('course_code', 'course_name', 'description', 'department')
        }),
        ('Academic Details', {
            'fields': ('credits', 'professor', 'prerequisites', 'semester', 'academic_year')
        }),
        ('Enrollment', {
            'fields': ('max_students', 'enrolled_students', 'tuition_fee')
        }),
        ('Schedule', {
            'fields': ('start_date', 'end_date', 'is_online')
        }),
        ('Analytics', {
            'fields': ('rating', 'completion_rate', 'average_grade'),
            'classes': ('collapse',)
        }),
        ('Status', {
            'fields': ('status',)
        })
    )
    
    readonly_fields = ('course_id', 'enrolled_students', 'created_at', 'updated_at')


@admin.register(CourseEnrollment)
class CourseEnrollmentAdmin(admin.ModelAdmin):
    list_display = ('student', 'course', 'enrollment_date', 'status', 'overall_grade', 'attendance_rate')
    list_filter = ('status', 'enrollment_date', 'course__department')
    search_fields = ('student__email', 'student__first_name', 'student__last_name', 'course__course_code')
    ordering = ('-enrollment_date',)
    
    fieldsets = (
        ('Enrollment Information', {
            'fields': ('course', 'student', 'enrollment_date', 'status')
        }),
        ('Academic Performance', {
            'fields': ('midterm_grade', 'final_grade', 'overall_grade', 'attendance_rate', 'assignments_completed')
        })
    )
    
    readonly_fields = ('enrollment_date',)