from rest_framework import serializers

from apps.courses.models import Course
from .models import Examination, Question
from apps.courses.serializers import serializers  # assuming there's a serializer for Course

class QuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Question
        fields = ['id', 'type', 'question', 'options', 'correct_answer', 'marks', 'explanation']

class ExaminationSerializer(serializers.ModelSerializer):
    course = serializers.SlugRelatedField(
        slug_field='course_code',
        queryset=Course.objects.all()
    )
    course_name = serializers.CharField(source='course.name', read_only=True)
    total_students = serializers.IntegerField(source='course.enrolled_students', read_only=True)  # using enrolled_students from SQL
    questions = QuestionSerializer(many=True, required=False)

    class Meta:
        model = Examination
        fields = [
            'id', 'title', 'type', 'course', 'course_name', 'due_date', 'duration',
            'total_marks', 'status', 'submissions', 'total_students', 'created_at',
            'description', 'instructions', 'questions', 'allowed_attempts',
            'shuffle_questions', 'show_results', 'submission_format', 'allowed_file_types', 'max_file_size'
        ]

    def create(self, validated_data):
        questions_data = validated_data.pop('questions', [])
        examination = Examination.objects.create(**validated_data)
        for question_data in questions_data:
            Question.objects.create(examination=examination, **question_data)
        return examination

    def update(self, instance, validated_data):
        questions_data = validated_data.pop('questions', [])
        instance = super().update(instance, validated_data)
        
        existing_questions = {q.id: q for q in instance.questions.all()}
        for question_data in questions_data:
            question_id = question_data.get('id')
            if question_id:
                question = existing_questions.pop(question_id, None)
                if question:
                    for attr, value in question_data.items():
                        setattr(question, attr, value)
                    question.save()
            else:
                Question.objects.create(examination=instance, **question_data)
        
        for question in existing_questions.values():
            question.delete()
        
        return instance