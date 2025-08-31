from django.db import models

from apps.courses.models import Course
# from courses.models import Course  # assuming Course is in another app

class Examination(models.Model):
    TYPE_CHOICES = [
        ('quiz', 'Quiz'),
        ('assignment', 'Assignment'),
        ('exam', 'Exam'),
    ]
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published'),
        ('closed', 'Closed'),
    ]
    SHOW_RESULTS_CHOICES = [
        ('after_submission', 'After Submission'),
        ('after_due_date', 'After Due Date'),
        ('manual', 'Manual Release'),
        ('never', 'Never Show'),
    ]

    title = models.CharField(max_length=255)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='examinations')
    due_date = models.DateTimeField()
    duration = models.IntegerField(null=True, blank=True)  # in minutes, null for assignments
    total_marks = models.IntegerField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    submissions = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    description = models.TextField(blank=True)
    instructions = models.TextField(blank=True)
    allowed_attempts = models.IntegerField(default=1)
    shuffle_questions = models.BooleanField(default=False)
    show_results = models.CharField(max_length=20, choices=SHOW_RESULTS_CHOICES, default='after_submission')
    submission_format = models.CharField(max_length=20, choices=[
        ('file', 'File Upload'),
        ('text', 'Text Entry'),
        ('both', 'Both File and Text'),
    ], null=True, blank=True)
    allowed_file_types = models.CharField(max_length=255, null=True, blank=True)
    max_file_size = models.IntegerField(null=True, blank=True)

    def __str__(self):
        return self.title

class Question(models.Model):
    QUESTION_TYPE_CHOICES = [
        ('multiple_choice', 'Multiple Choice'),
        ('true_false', 'True/False'),
        ('short_answer', 'Short Answer'),
        ('essay', 'Essay'),
        ('fill_blank', 'Fill in the Blank'),
    ]

    examination = models.ForeignKey(Examination, on_delete=models.CASCADE, related_name='questions')
    type = models.CharField(max_length=20, choices=QUESTION_TYPE_CHOICES)
    question = models.TextField()
    options = models.JSONField(null=True, blank=True)  # for multiple choice
    correct_answer = models.JSONField(null=True, blank=True)  # can be index for MC, text for others
    marks = models.IntegerField()
    explanation = models.TextField(blank=True)

    def __str__(self):
        return f"{self.type}: {self.question[:50]}"