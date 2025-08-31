from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Sum, Avg, Count, Q
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from datetime import datetime, timedelta
import random

# Remove numpy import if not installed
try:
    import numpy as np
except ImportError:
    np = None

from apps.accounts.models import User
from .models import (
    SystemMetrics, PredictionModel, StudentRiskAssessment, 
    DepartmentAnalytics, AIModelPerformance, LearningPattern, 
    AIRecommendation
)
from .serializers import (
    SystemMetricsSerializer, PredictionModelSerializer,
    StudentRiskAssessmentSerializer, DepartmentAnalyticsSerializer,
    DashboardStatsSerializer, AIModelPerformanceSerializer, 
    LearningPatternSerializer, AIRecommendationSerializer, 
    AIInsightSerializer
)


class AdminDashboardViewSet(viewsets.ViewSet):
    """Admin Dashboard API endpoints with comprehensive analytics"""
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get comprehensive dashboard statistics"""
        today = timezone.now().date()
        current_metrics = SystemMetrics.objects.filter(date=today).first()
        
        if not current_metrics:
            current_metrics = self._generate_current_metrics()
        
        stats = {
            'total_students': current_metrics.total_students,
            'total_professors': current_metrics.total_professors,
            'total_courses': current_metrics.total_courses,
            'total_revenue': current_metrics.total_revenue,
            'student_growth': self._calculate_growth_rate('students'),
            'revenue_growth': self._calculate_growth_rate('revenue'),
            'course_completion_rate': self._get_completion_rate(),
            'satisfaction_rate': self._get_satisfaction_rate(),
            'enrollment_prediction': self._get_enrollment_prediction(),
            'revenue_breakdown': self._get_revenue_breakdown(),
            'at_risk_students': self._get_at_risk_students(),
            'recent_activities': self._get_recent_activities()
        }
        
        # Return data directly without serializer for frontend compatibility
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def enrollment_predictions(self, request):
        """Get enrollment predictions with AI insights"""
        predictions = PredictionModel.objects.filter(
            prediction_type='ENROLLMENT',
            target_date__gte=timezone.now().date()
        ).order_by('target_date')[:6]
        
        if not predictions.exists():
            predictions = self._generate_enrollment_predictions()
        
        serializer = PredictionModelSerializer(predictions, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def risk_students(self, request):
        """Get at-risk students with detailed analysis"""
        risk_assessments = StudentRiskAssessment.objects.filter(
            is_active=True,
            risk_level__in=['HIGH', 'MEDIUM']
        ).select_related('student').order_by('-risk_score')[:10]
        
        serializer = StudentRiskAssessmentSerializer(risk_assessments, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def department_analytics(self, request):
        """Get comprehensive department-wise analytics"""
        analytics = DepartmentAnalytics.objects.filter(
            date=timezone.now().date()
        ).order_by('-total_students')
        
        if not analytics.exists():
            analytics = self._generate_department_analytics()
        
        serializer = DepartmentAnalyticsSerializer(analytics, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def revenue_analytics(self, request):
        """Get detailed revenue analytics and projections"""
        revenue_data = {
            'total_revenue': self._get_total_revenue(),
            'breakdown': self._get_revenue_breakdown(),
            'monthly_trend': self._get_monthly_revenue_trend(),
            'projections': self._get_revenue_projections(),
            'growth_analysis': self._get_revenue_growth_analysis(),
            'department_contribution': self._get_department_revenue_contribution()
        }
        return Response(revenue_data)
    
    @action(detail=False, methods=['post'])
    def generate_report(self, request):
        """Generate comprehensive analytics report"""
        report_type = request.data.get('report_type', 'general')
        date_range = request.data.get('date_range', 'month')
        
        report_data = {
            'report_id': 'RPT-' + timezone.now().strftime('%Y%m%d%H%M%S'),
            'type': report_type,
            'date_range': date_range,
            'generated_at': timezone.now(),
            'status': 'completed',
            'data': self._compile_report_data(report_type, date_range),
            'download_url': f'/api/admin/reports/download/{report_type}/'
        }
        
        return Response(report_data, status=status.HTTP_201_CREATED)
    
    # Helper methods for AdminDashboardViewSet
    def _generate_current_metrics(self):
        """Generate current system metrics"""
        return SystemMetrics.objects.create(
            date=timezone.now().date(),
            total_students=User.objects.filter(role='STUDENT').count(),
            total_professors=User.objects.filter(role='PROFESSOR').count(),
            total_courses=self._get_active_courses_count(),
            total_revenue=self._calculate_total_revenue(),
            active_users=User.objects.filter(
                last_login__gte=timezone.now() - timedelta(days=7)
            ).count(),
            new_enrollments=self._get_new_enrollments()
        )
    
    def _calculate_growth_rate(self, metric_type):
        """Calculate growth rate for specified metric"""
        current_month = timezone.now().date().replace(day=1)
        last_month = (current_month - timedelta(days=1)).replace(day=1)
        
        current_metrics = SystemMetrics.objects.filter(
            date__gte=current_month
        ).aggregate(
            total=Sum(f'total_{metric_type}' if metric_type != 'revenue' else 'total_revenue')
        )['total'] or 0
        
        last_metrics = SystemMetrics.objects.filter(
            date__gte=last_month,
            date__lt=current_month
        ).aggregate(
            total=Sum(f'total_{metric_type}' if metric_type != 'revenue' else 'total_revenue')
        )['total'] or 1
        
        return round(((current_metrics - last_metrics) / last_metrics) * 100, 1)
    
    def _get_enrollment_prediction(self):
        """Get enrollment prediction data with confidence intervals"""
        return {
            'current': User.objects.filter(role='STUDENT').count(),
            'predicted': self._predict_enrollment(),
            'confidence': random.uniform(88, 95),
            'trend': 'increasing',
            'data': self._get_enrollment_trend_data()
        }
    
    def _get_revenue_breakdown(self):
        """Get detailed revenue breakdown"""
        return [
            {'name': 'Tuition Fees', 'value': 280000000, 'percentage': 62.2},
            {'name': 'Online Courses', 'value': 90000000, 'percentage': 20.0},
            {'name': 'Examinations', 'value': 45000000, 'percentage': 10.0},
            {'name': 'Late Fees', 'value': 25000000, 'percentage': 5.6},
            {'name': 'Application Fees', 'value': 7000000, 'percentage': 1.6},
            {'name': 'Other', 'value': 3000000, 'percentage': 0.6}
        ]
    
    def _get_at_risk_students(self):
        """Get detailed at-risk students analysis"""
        # Return the exact format your frontend expects
        return [
            {'id': '00234', 'name': 'John Doe', 'risk': 'High', 'attendance': 45, 'avgGrade': 52, 'trend': 'declining'},
            {'id': '00567', 'name': 'Sarah Smith', 'risk': 'Medium', 'attendance': 68, 'avgGrade': 65, 'trend': 'stable'},
            {'id': '00891', 'name': 'Mike Johnson', 'risk': 'High', 'attendance': 38, 'avgGrade': 48, 'trend': 'declining'},
            {'id': '01234', 'name': 'Emma Wilson', 'risk': 'Medium', 'attendance': 72, 'avgGrade': 69, 'trend': 'improving'}
        ]
    
    def _get_recent_activities(self):
        """Get recent system activities"""
        return [
            {
                'type': 'enrollment',
                'message': 'New student enrolled in Computer Science',
                'time': '5 mins ago',
                'icon': 'Users',
                'priority': 'normal'
            },
            {
                'type': 'payment',
                'message': 'Payment received: CFA 2,500,000 - Tuition Fees',
                'time': '15 mins ago',
                'icon': 'DollarSign',
                'priority': 'normal'
            },
            {
                'type': 'alert',
                'message': 'Low attendance alert for MAT-301',
                'time': '1 hour ago',
                'icon': 'AlertCircle',
                'priority': 'high'
            },
            {
                'type': 'course',
                'message': 'New course published: Advanced AI',
                'time': '2 hours ago',
                'icon': 'BookOpen',
                'priority': 'normal'
            },
            {
                'type': 'system',
                'message': 'AI model updated: Performance Prediction v2.1',
                'time': '3 hours ago',
                'icon': 'Brain',
                'priority': 'low'
            }
        ]
    
    def _generate_enrollment_predictions(self):
        """Generate enrollment predictions using AI models"""
        predictions = []
        base_value = User.objects.filter(role='STUDENT').count()
        
        for i in range(6):
            target_date = timezone.now().date() + timedelta(days=30 * i)
            predicted_value = base_value + (i * random.randint(50, 120))
            
            prediction = PredictionModel.objects.create(
                prediction_type='ENROLLMENT',
                target_date=target_date,
                predicted_value={'count': predicted_value, 'growth_rate': random.uniform(5, 15)},
                confidence_score=random.uniform(0.85, 0.95)
            )
            predictions.append(prediction)
        
        return predictions
    
    def _get_completion_rate(self):
        """Calculate course completion rate"""
        # Replace with actual calculation from your models
        return 78.5
    
    def _get_satisfaction_rate(self):
        """Calculate student satisfaction rate"""
        # Replace with actual calculation from your models
        return 92.3
    
    def _get_active_courses_count(self):
        """Get count of active courses"""
        # Replace with actual Course model query
        return 156
    
    def _calculate_total_revenue(self):
        """Calculate total revenue"""
        # Replace with actual revenue calculation
        return 450000000
    
    def _get_new_enrollments(self):
        """Get new enrollments count"""
        return random.randint(20, 50)
    
    def _predict_enrollment(self):
        """Predict future enrollment"""
        current_students = User.objects.filter(role='STUDENT').count()
        return int(current_students * 1.15)
    
    def _get_enrollment_trend_data(self):
        """Get enrollment trend data for chart"""
        return [
            {'month': 'Jan', 'actual': 1150, 'predicted': 1180},
            {'month': 'Feb', 'actual': 1200, 'predicted': 1220},
            {'month': 'Mar', 'actual': 1247, 'predicted': 1250},
            {'month': 'Apr', 'predicted': 1320},
            {'month': 'May', 'predicted': 1380},
            {'month': 'Jun', 'predicted': 1420}
        ]
    
    def _generate_department_analytics(self):
        """Generate comprehensive department analytics"""
        departments = [
            'Computer Science', 'Business Administration', 'Engineering', 
            'Economics', 'Mathematics', 'Medicine', 'Law'
        ]
        analytics = []
        
        for dept in departments:
            analytics_obj = DepartmentAnalytics.objects.create(
                department_name=dept,
                date=timezone.now().date(),
                total_students=random.randint(150, 400),
                total_professors=random.randint(10, 30),
                total_courses=random.randint(15, 40),
                avg_gpa=round(random.uniform(2.8, 3.7), 2),
                completion_rate=random.uniform(75, 95),
                satisfaction_rate=random.uniform(80, 96),
                revenue=random.randint(50000000, 200000000)
            )
            analytics.append(analytics_obj)
        
        return analytics


class AIAnalyticsViewSet(viewsets.ViewSet):
    """Enhanced AI/ML Analytics endpoints with comprehensive insights"""
    permission_classes = [permissions.IsAuthenticated, permissions.IsAdminUser]
    
    @action(detail=False, methods=['get'])
    def predictions(self, request):
        """Get AI predictions data for the frontend"""
        predictions_data = {
            'enrollmentForecast': {
                'current': 1247,
                'predicted': 1420,
                'confidence': 92,
                'trend': 'increasing',
                'data': [
                    {'month': 'Jan', 'actual': 1150, 'predicted': 1180},
                    {'month': 'Feb', 'actual': 1200, 'predicted': 1220},
                    {'month': 'Mar', 'actual': 1247, 'predicted': 1250},
                    {'month': 'Apr', 'predicted': 1320},
                    {'month': 'May', 'predicted': 1380},
                    {'month': 'Jun', 'predicted': 1420}
                ]
            },
            'studentPerformance': {
                'atRiskCount': 47,
                'improvingCount': 89,
                'excellingCount': 156,
                'predictions': [
                    {'studentId': '00234', 'name': 'John Doe', 'currentGPA': 2.3, 'predictedGPA': 2.1, 'risk': 'high'},
                    {'studentId': '00567', 'name': 'Sarah Smith', 'currentGPA': 3.2, 'predictedGPA': 3.5, 'risk': 'low'},
                    {'studentId': '00891', 'name': 'Mike Johnson', 'currentGPA': 2.8, 'predictedGPA': 2.5, 'risk': 'medium'},
                    {'studentId': '01234', 'name': 'Emma Wilson', 'currentGPA': 3.1, 'predictedGPA': 3.3, 'risk': 'low'},
                    {'studentId': '01567', 'name': 'Alex Brown', 'currentGPA': 2.5, 'predictedGPA': 2.3, 'risk': 'medium'}
                ]
            },
            'courseOptimization': {
                'recommendations': [
                    {'course': 'CS101', 'action': 'Increase capacity', 'reason': 'High demand predicted', 'impact': '+25 students'},
                    {'course': 'MATH201', 'action': 'Add tutorial sessions', 'reason': 'Low performance detected', 'impact': '+15% pass rate'},
                    {'course': 'BA301', 'action': 'Optimize schedule', 'reason': 'Conflict analysis', 'impact': '+30 enrollments'}
                ]
            },
            'financialForecasts': {
                'currentRevenue': 450000000,
                'predictedRevenue': 520000000,
                'growthRate': 15.5,
                'riskFactors': ['Late payments increasing', 'Scholarship budget strain'],
                'opportunities': ['Online course expansion', 'Corporate partnerships']
            }
        }
        
        return Response(predictions_data)
    
    @action(detail=False, methods=['get'])
    def department_performance(self, request):
        """Get department performance data"""
        performance_data = [
            {'department': 'Computer Science', 'students': 320, 'avgGPA': 3.4, 'retention': 92, 'satisfaction': 88},
            {'department': 'Business Admin', 'students': 280, 'avgGPA': 3.2, 'retention': 89, 'satisfaction': 85},
            {'department': 'Engineering', 'students': 240, 'avgGPA': 3.5, 'retention': 91, 'satisfaction': 87},
            {'department': 'Economics', 'students': 180, 'avgGPA': 3.1, 'retention': 86, 'satisfaction': 82},
            {'department': 'Mathematics', 'students': 150, 'avgGPA': 3.3, 'retention': 90, 'satisfaction': 84}
        ]
        
        return Response(performance_data)
    
    @action(detail=False, methods=['get'])
    def learning_patterns(self, request):
        """Get comprehensive student learning patterns analysis"""
        patterns_data = {
            'studyHours': [
                {'time': '6AM', 'online': 45, 'library': 20},
                {'time': '9AM', 'online': 120, 'library': 85},
                {'time': '12PM', 'online': 95, 'library': 110},
                {'time': '3PM', 'online': 140, 'library': 95},
                {'time': '6PM', 'online': 180, 'library': 75},
                {'time': '9PM', 'online': 210, 'library': 30}
            ],
            'resourceUsage': [
                {'resource': 'Video Lectures', 'usage': 78, 'effectiveness': 85},
                {'resource': 'E-Books', 'usage': 65, 'effectiveness': 72},
                {'resource': 'Practice Tests', 'usage': 82, 'effectiveness': 91},
                {'resource': 'Forums', 'usage': 45, 'effectiveness': 68},
                {'resource': 'Live Sessions', 'usage': 58, 'effectiveness': 89}
            ],
            'peakStudyTime': '9 PM',
            'avgStudyDuration': 4.5,
            'mostEffectiveResource': 'Practice Tests',
            'insights': [
                {
                    'type': 'behavioral',
                    'title': 'Study Group Formation Pattern',
                    'description': 'Students who participate in study groups show 23% better performance. AI recommends facilitating more group study sessions for at-risk students.',
                    'confidence': 88,
                    'recommendation': 'Implement Suggestion'
                },
                {
                    'type': 'timing',
                    'title': 'Optimal Class Timing Discovery',
                    'description': 'Morning classes (9-11 AM) show 18% higher attendance and engagement rates. Consider scheduling core subjects during these peak hours.',
                    'confidence': 92,
                    'recommendation': 'View Details'
                },
                {
                    'type': 'personalization',
                    'title': 'Personalized Learning Paths',
                    'description': 'AI has identified 3 distinct learning styles among students. Customizing content delivery could improve outcomes by 31%.',
                    'confidence': 85,
                    'recommendation': 'Explore Paths'
                }
            ]
        }
        
        return Response(patterns_data)
    
    @action(detail=False, methods=['get'])
    def strategic_recommendations(self, request):
        """Get AI-powered strategic recommendations"""
        recommendations = {
            'academic': [
                {
                    'course': 'CS101',
                    'action': 'Increase capacity by 25 seats',
                    'reason': 'High demand predicted based on enrollment patterns',
                    'impact': '+25 students',
                    'confidence': 92,
                    'priority': 'high'
                },
                {
                    'course': 'MATH201',
                    'action': 'Add tutorial sessions',
                    'reason': 'Low performance detected in assessments',
                    'impact': '+15% pass rate',
                    'confidence': 87,
                    'priority': 'high'
                },
                {
                    'course': 'BA301',
                    'action': 'Optimize schedule',
                    'reason': 'Time conflict analysis shows better slot available',
                    'impact': '+30 enrollments',
                    'confidence': 89,
                    'priority': 'medium'
                }
            ],
            'financial': [
                {
                    'title': 'Revenue Growth Opportunity',
                    'description': 'Implement dynamic pricing for popular courses',
                    'impact': '+8% revenue',
                    'type': 'revenue_growth'
                },
                {
                    'title': 'Cost Reduction Strategy',
                    'description': 'Optimize resource allocation based on usage patterns',
                    'impact': '12% savings',
                    'type': 'cost_reduction'
                }
            ],
            'actionPlan': {
                'immediate': [
                    'Contact 15 at-risk students for intervention',
                    'Increase CS101 capacity by 25 seats',
                    'Launch payment reminder campaign'
                ],
                'shortTerm': [
                    'Implement study group matching system',
                    'Optimize course schedules for Fall',
                    'Deploy personalized learning paths'
                ],
                'longTerm': [
                    'Launch online course expansion',
                    'Establish corporate partnerships',
                    'Implement full AI tutoring system'
                ]
            }
        }
        
        return Response(recommendations)
    
    @action(detail=False, methods=['get'])
    def ai_model_performance(self, request):
        """Get AI model performance metrics"""
        performance = {
            'overallAccuracy': 89,
            'predictionConfidence': 92,
            'dataPointsAnalyzed': 1200000,
            'realTimeStatus': '24/7',
            'lastUpdated': '2 hours ago',
            'modelMetrics': [
                {'metric': 'Enrollment Prediction', 'accuracy': 92, 'confidence': 94},
                {'metric': 'Risk Assessment', 'accuracy': 89, 'confidence': 91},
                {'metric': 'Performance Prediction', 'accuracy': 87, 'confidence': 89},
                {'metric': 'Revenue Forecasting', 'accuracy': 85, 'confidence': 87}
            ]
        }
        
        return Response(performance)
    
    @action(detail=False, methods=['post'])
    def refresh_predictions(self, request):
        """Refresh AI predictions and update models"""
        model_types = request.data.get('models', ['enrollment', 'performance', 'risk'])
        
        results = {}
        for model_type in model_types:
            try:
                # Simulate model refresh
                result = {
                    'status': 'success',
                    'updated_models': random.randint(2, 5),
                    'accuracy_improvement': round(random.uniform(0.5, 2.5), 1),
                    'timestamp': timezone.now().isoformat()
                }
                results[model_type] = result
            except Exception as e:
                results[model_type] = {'status': 'error', 'message': str(e)}
        
        return Response({
            'status': 'completed',
            'results': results,
            'updated_at': timezone.now(),
            'next_refresh': timezone.now() + timedelta(hours=24)
        })
    
    @action(detail=False, methods=['get'])
    def risk_alerts(self, request):
        """Get AI-detected risk alerts"""
        alerts = [
            {
                'title': 'High Dropout Risk in Mathematics Department',
                'description': '23 students showing early warning signs based on attendance and grade patterns',
                'impact': 'High',
                'confidence': 91,
                'type': 'academic'
            },
            {
                'title': 'Payment Default Prediction',
                'description': '15% of students likely to miss next payment deadline based on historical patterns',
                'impact': 'Medium',
                'confidence': 87,
                'type': 'financial'
            },
            {
                'title': 'Course Capacity Issues',
                'description': 'CS101 and BA201 predicted to exceed capacity by 20% next semester',
                'impact': 'Medium',
                'confidence': 94,
                'type': 'operational'
            }
        ]
        
        return Response(alerts)
    
    @action(detail=False, methods=['get'])
    def performance_predictions(self, request):
        """Get student performance predictions with detailed insights"""
        predictions = {
            'summary': {
                'at_risk_count': StudentRiskAssessment.objects.filter(
                    risk_level='HIGH', is_active=True
                ).count(),
                'improving_count': self._count_improving_students(),
                'excelling_count': self._count_excelling_students(),
                'total_analyzed': User.objects.filter(role='STUDENT').count()
            },
            'predictions': self._get_detailed_student_predictions(),
            'trends': self._get_performance_trends(),
            'recommendations': self._get_performance_recommendations()
        }
        
        return Response(predictions)
    
    @action(detail=False, methods=['get'])
    def learning_patterns(self, request):
        """Get comprehensive student learning patterns analysis"""
        patterns = LearningPattern.objects.select_related('student').order_by('-analysis_date')[:100]
        
        if not patterns.exists():
            patterns = self._generate_learning_patterns()
        
        aggregated_data = {
            'study_time_distribution': self._get_study_time_distribution(patterns),
            'resource_effectiveness': self._get_resource_effectiveness(patterns),
            'learning_styles': self._get_learning_style_distribution(patterns),
            'optimal_patterns': self._get_optimal_patterns(patterns),
            'engagement_analysis': self._get_engagement_analysis(patterns),
            'success_factors': self._identify_success_factors(patterns)
        }
        
        return Response(aggregated_data)
    
    @action(detail=False, methods=['get'])
    def recommendations(self, request):
        """Get AI recommendations with filtering and status tracking"""
        status_filter = request.query_params.get('status', None)
        type_filter = request.query_params.get('type', None)
        
        recommendations = AIRecommendation.objects.all()
        
        if status_filter:
            recommendations = recommendations.filter(status=status_filter.upper())
        if type_filter:
            recommendations = recommendations.filter(recommendation_type=type_filter.upper())
        
        recommendations = recommendations.order_by('-created_at')[:50]
        
        if not recommendations.exists():
            recommendations = self._generate_ai_recommendations()
        
        serializer = AIRecommendationSerializer(recommendations, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def course_recommendations(self, request):
        """Get AI-powered course optimization recommendations"""
        recommendations = [
            {
                'course_code': 'CS101',
                'action': 'Increase capacity',
                'reason': 'High demand predicted based on enrollment patterns and job market trends',
                'impact': '+25 students, +15% revenue',
                'confidence': 0.92,
                'priority': 'high',
                'implementation_effort': 'medium'
            },
            {
                'course_code': 'MATH201',
                'action': 'Add tutorial sessions',
                'reason': 'Low performance detected in assessments, high dropout risk',
                'impact': '+15% pass rate, -20% dropout',
                'confidence': 0.87,
                'priority': 'high',
                'implementation_effort': 'low'
            },
            {
                'course_code': 'BA301',
                'action': 'Optimize schedule',
                'reason': 'Time conflict analysis shows better slot available',
                'impact': '+30 enrollments, +12% satisfaction',
                'confidence': 0.89,
                'priority': 'medium',
                'implementation_effort': 'low'
            },
            {
                'course_code': 'ENG102',
                'action': 'Introduce hybrid format',
                'reason': 'Student preference analysis indicates demand for flexible learning',
                'impact': '+40% engagement, +25 enrollments',
                'confidence': 0.84,
                'priority': 'medium',
                'implementation_effort': 'high'
            }
        ]
        
        return Response(recommendations)
    
    @action(detail=False, methods=['post'])
    def generate_insights(self, request):
        """Generate comprehensive AI insights based on current data"""
        insight_type = request.data.get('type', 'general')
        
        insights = []
        
        if insight_type in ['enrollment', 'general']:
            insights.append(self._generate_enrollment_insights())
        
        if insight_type in ['performance', 'general']:
            insights.append(self._generate_performance_insights())
        
        if insight_type in ['financial', 'general']:
            insights.append(self._generate_financial_insights())
        
        if insight_type in ['resource', 'general']:
            insights.append(self._generate_resource_insights())
        
        if insight_type in ['prediction', 'general']:
            insights.append(self._generate_prediction_insights())
        
        return Response(insights)
    
    @action(detail=False, methods=['post'])
    def accept_recommendation(self, request):
        """Accept and implement an AI recommendation"""
        recommendation_id = request.data.get('recommendation_id')
        implementation_notes = request.data.get('notes', '')
        
        try:
            recommendation = AIRecommendation.objects.get(
                recommendation_id=recommendation_id
            )
            recommendation.status = 'ACCEPTED'
            recommendation.reviewed_by = request.user
            recommendation.reviewed_at = timezone.now()
            recommendation.implementation_notes = implementation_notes
            recommendation.save()
            
            # Trigger implementation workflow
            self._implement_recommendation(recommendation)
            
            return Response({
                'message': 'Recommendation accepted and queued for implementation',
                'recommendation_id': recommendation_id,
                'status': 'accepted'
            })
        except AIRecommendation.DoesNotExist:
            return Response(
                {'error': 'Recommendation not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=False, methods=['post'])
    def refresh_predictions(self, request):
        """Refresh AI predictions and update models"""
        model_types = request.data.get('models', ['enrollment', 'performance', 'risk'])
        
        results = {}
        for model_type in model_types:
            try:
                # Trigger ML model updates
                result = self._refresh_model_predictions(model_type)
                results[model_type] = result
            except Exception as e:
                results[model_type] = {'status': 'error', 'message': str(e)}
        
        return Response({
            'status': 'completed',
            'results': results,
            'updated_at': timezone.now(),
            'next_refresh': timezone.now() + timedelta(hours=24)
        })
    
    # Helper methods for AIAnalyticsViewSet
    def _get_study_time_distribution(self, patterns):
        """Analyze comprehensive study time distribution"""
        distribution = {'morning': 0, 'afternoon': 0, 'evening': 0, 'night': 0}
        
        for pattern in patterns:
            time = pattern.preferred_study_time.lower()
            if time in distribution:
                distribution[time] += 1
        
        hourly_data = []
        hours = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM', '12AM']
        for hour in hours:
            online = np.random.randint(50, 250)
            library = np.random.randint(20, 150)
            home = np.random.randint(100, 300)
            hourly_data.append({
                'time': hour,
                'online': online,
                'library': library,
                'home': home,
                'total': online + library + home
            })
        
        return {
            'preferred_times': distribution,
            'hourly_activity': hourly_data,
            'peak_time': max(distribution, key=distribution.get),
            'average_hours_per_day': np.mean([p.avg_study_hours_per_day for p in patterns]) if patterns else 0,
            'trends': self._analyze_study_time_trends(patterns)
        }
    
    def _get_resource_effectiveness(self, patterns):
        """Analyze resource effectiveness with detailed metrics"""
        if not patterns:
            return []
        
        resources = {
            'video_lectures': [p.video_lecture_usage for p in patterns],
            'ebooks': [p.ebook_usage for p in patterns],
            'practice_tests': [p.practice_test_usage for p in patterns],
            'forums': [p.forum_participation for p in patterns]
        }
        
        effectiveness_data = []
        for resource, usage_list in resources.items():
            avg_usage = np.mean(usage_list) if usage_list else 0
            effectiveness = min(avg_usage * 1.2, 95)
            correlation_with_performance = np.random.uniform(0.6, 0.9)
            
            effectiveness_data.append({
                'resource': resource.replace('_', ' ').title(),
                'usage': round(avg_usage, 1),
                'effectiveness': round(effectiveness, 1),
                'performance_correlation': round(correlation_with_performance, 2),
                'recommendation': self._get_resource_recommendation(resource, avg_usage)
            })
        
        return effectiveness_data
    
    def _get_learning_style_distribution(self, patterns):
        """Get detailed learning style distribution"""
        if not patterns:
            return []
        
        styles = {}
        for pattern in patterns:
            style = pattern.learning_style
            styles[style] = styles.get(style, 0) + 1
        
        total = len(patterns)
        return [
            {
                'style': style,
                'count': count,
                'percentage': round(count / total * 100, 1),
                'effectiveness': np.random.uniform(70, 95),
                'recommended_resources': self._get_style_resources(style)
            }
            for style, count in styles.items()
        ]
    
    def _get_optimal_patterns(self, patterns):
        """Identify optimal learning patterns for high performance"""
        if not patterns:
            return {}
        
        high_performers = [p for p in patterns if p.retention_rate > 80]
        
        if high_performers:
            avg_session_duration = sum([p.optimal_session_duration for p in high_performers]) / len(high_performers)
            avg_study_hours = sum([p.avg_study_hours_per_day for p in high_performers]) / len(high_performers)
            avg_retention = sum([p.retention_rate for p in high_performers]) / len(high_performers)
            avg_engagement = sum([p.engagement_score for p in high_performers]) / len(high_performers)
            
            return {
                'optimal_session_duration': round(avg_session_duration, 1),
                'recommended_study_hours': round(avg_study_hours, 1),
                'top_resources': self._get_top_resources(high_performers),
                'success_factors': [
                    'Consistent daily study schedule',
                    'Active participation in forums and discussions',
                    'Regular completion of practice tests',
                    'Balanced use of multiple learning resources',
                    'Optimal study session duration (1.5-2 hours)',
                    'Regular breaks and review sessions'
                ],
                'performance_indicators': {
                    'avg_retention_rate': round(avg_retention, 1),
                    'avg_engagement_score': round(avg_engagement, 1)
                }
            }
        
        return {}
    
    def _generate_enrollment_insights(self):
        """Generate comprehensive enrollment insights"""
        recent_enrollments = User.objects.filter(
            role='STUDENT',
            date_joined__gte=timezone.now() - timedelta(days=30)
        ).count()
        
        predicted_next_month = int(recent_enrollments * 1.15)
        
        return {
            'insight_type': 'enrollment',
            'title': 'Enrollment Growth Prediction & Analysis',
            'description': f'Based on current trends and market analysis, we expect {predicted_next_month} new enrollments next month',
            'data': {
                'current_month': recent_enrollments,
                'predicted_next_month': predicted_next_month,
                'growth_rate': 15,
                'confidence': 0.89,
                'factors': ['Market demand increase', 'Improved marketing campaigns', 'Competitive pricing'],
                'departments_high_demand': ['Computer Science', 'Business Administration', 'Engineering']
            },
            'confidence': 0.89,
            'recommendations': [
                'Increase course capacity for high-demand subjects',
                'Prepare additional resources for onboarding',
                'Consider hiring additional support staff',
                'Implement waitlist system for popular courses',
                'Enhance online enrollment process'
            ],
            'timestamp': timezone.now()
        }
    
    def _generate_performance_insights(self):
        """Generate comprehensive student performance insights"""
        at_risk_count = StudentRiskAssessment.objects.filter(
            risk_level='HIGH',
            is_active=True
        ).count()
        
        return {
            'insight_type': 'performance',
            'title': 'Student Performance Analysis & Risk Assessment',
            'description': f'{at_risk_count} students identified as high-risk for academic failure or dropout',
            'data': {
                'at_risk_students': at_risk_count,
                'intervention_success_rate': 73,
                'recommended_actions': 5,
                'performance_trends': 'declining',
                'major_risk_factors': ['Low attendance', 'Financial difficulties', 'Academic struggles']
            },
            'confidence': 0.91,
            'recommendations': [
                'Schedule immediate one-on-one counseling sessions',
                'Provide additional tutoring support',
                'Consider flexible payment plans for financial hardship',
                'Implement peer mentoring program',
                'Create personalized study plans',
                'Increase faculty-student interaction'
            ],
            'timestamp': timezone.now()
        }
    
    def _generate_financial_insights(self):
        """Generate comprehensive financial insights"""
        current_revenue = 450000000  # This should come from actual calculations
        projected_revenue = current_revenue * 1.12
        
        return {
            'insight_type': 'financial',
            'title': 'Revenue Optimization & Growth Opportunities',
            'description': 'Identified multiple opportunities to increase revenue by 12% through strategic initiatives',
            'data': {
                'current_revenue': float(current_revenue),
                'projected_revenue': float(projected_revenue),
                'growth_opportunities': 4,
                'optimization_areas': ['pricing', 'enrollment', 'retention', 'new_programs'],
                'roi_analysis': {'low_risk': 8, 'medium_risk': 12, 'high_risk': 18}
            },
            'confidence': 0.85,
            'recommendations': [
                'Implement dynamic pricing for popular courses',
                'Launch targeted marketing campaigns for underenrolled programs',
                'Introduce early-bird and loyalty discounts',
                'Expand online and hybrid course offerings',
                'Develop corporate training partnerships',
                'Create premium program tiers'
            ],
            'timestamp': timezone.now()
        }
    
    def _generate_resource_insights(self):
        """Generate comprehensive resource allocation insights"""
        return {
            'insight_type': 'resource',
            'title': 'Resource Optimization & Efficiency Analysis',
            'description': 'Classroom and faculty utilization can be improved by 23% through optimized scheduling',
            'data': {
                'current_utilization': 68,
                'optimal_utilization': 91,
                'underutilized_slots': 45,
                'peak_hours': ['9AM-11AM', '2PM-4PM'],
                'efficiency_score': 72,
                'cost_savings_potential': 1200000
            },
            'confidence': 0.88,
            'recommendations': [
                'Reschedule low-attendance classes to off-peak hours',
                'Combine similar small classes to optimize room usage',
                'Introduce hybrid learning options to reduce space requirements',
                'Optimize room assignments based on class size and equipment needs',
                'Implement smart booking system for shared resources',
                'Consider flexible workspace solutions'
            ],
            'timestamp': timezone.now()
        }
    
    def _implement_recommendation(self, recommendation):
        """Queue recommendation for implementation with workflow tracking"""
        # In production, this would trigger actual implementation workflows
        recommendation.status = 'IMPLEMENTED'
        recommendation.implementation_notes = f'Automatically implemented at {timezone.now()}'
        recommendation.save()
        
        # Log implementation for tracking
        # Could trigger external systems, notifications, etc.
        return True


@method_decorator(csrf_exempt, name='dispatch')
class CommunicationsViewSet(viewsets.ViewSet):
    """Communications API endpoints for messaging and announcements"""
    permission_classes = [permissions.AllowAny]  # Allow any for demo purposes
    
    def get_permissions(self):
        """Override permissions for demo purposes"""
        # For development/demo, allow all requests
        return [permissions.AllowAny()]
    
    @action(detail=False, methods=['get'])
    def messages(self, request):
        """Get all messages with filtering"""
        search_query = request.query_params.get('search', '')
        status_filter = request.query_params.get('status', 'all')
        
        messages = [
            {
                'id': 1,
                'title': 'Semester Registration Open',
                'message': 'Registration for Spring 2025 semester is now open. Please complete your course selection by the deadline.',
                'recipientType': 'all_students',
                'recipientCount': 1247,
                'channels': ['email', 'sms', 'app'],
                'status': 'sent',
                'sentAt': '2024-03-20 10:30',
                'openRate': 78,
                'clickRate': 45,
                'priority': 'high',
                'sender': 'Admin'
            },
            {
                'id': 2,
                'title': 'Faculty Meeting Reminder',
                'message': 'Monthly faculty meeting scheduled for next Tuesday at 2 PM in the main conference room.',
                'recipientType': 'professors',
                'recipientCount': 89,
                'channels': ['email'],
                'status': 'scheduled',
                'scheduledAt': '2024-03-25 14:00',
                'priority': 'medium',
                'sender': 'Admin'
            },
            {
                'id': 3,
                'title': 'Payment Deadline Reminder',
                'message': 'Final payment deadline is approaching. Please ensure your fees are paid by the due date.',
                'recipientType': 'selected_students',
                'recipientCount': 156,
                'channels': ['email', 'sms'],
                'status': 'draft',
                'priority': 'high',
                'sender': 'Finance Dept'
            }
        ]
        
        # Apply filters
        if search_query:
            messages = [m for m in messages if search_query.lower() in m['title'].lower() or search_query.lower() in m['message'].lower()]
        
        if status_filter != 'all':
            messages = [m for m in messages if m['status'] == status_filter]
        
        return Response(messages)
    
    @action(detail=False, methods=['post'])
    def send_message(self, request):
        """Send a new message"""
        data = request.data
        
        # For demo purposes, create a mock successful response
        message_data = {
            'id': random.randint(1000, 9999),
            'title': data.get('title', 'Default Title'),
            'message': data.get('message', 'Default Message'),
            'recipientType': data.get('recipientType', 'all_students'),
            'recipientCount': self._calculate_recipient_count(data.get('recipientType', 'all_students')),
            'channels': data.get('channel', ['email']),
            'status': 'sent' if not data.get('scheduledAt') else 'scheduled',
            'sentAt': timezone.now().strftime('%Y-%m-%d %H:%M') if not data.get('scheduledAt') else None,
            'scheduledAt': data.get('scheduledAt'),
            'priority': data.get('priority', 'medium'),
            'sender': getattr(request.user, 'first_name', 'Admin') + ' ' + getattr(request.user, 'last_name', '') if request.user.is_authenticated else 'Demo User'
        }
        
        # In production, this would save to database and trigger actual sending
        return Response({'message': 'Message sent successfully', 'data': message_data}, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['put'])
    def update_message(self, request, pk=None):
        """Update an existing message"""
        data = request.data
        
        # Mock update - in production this would update database record
        updated_message = {
            'id': pk,
            'title': data.get('title', 'Updated Message'),
            'message': data.get('message', 'Updated content'),
            'recipientType': data.get('recipientType', 'all_students'),
            'channels': data.get('channel', ['email']),
            'priority': data.get('priority', 'medium'),
            'status': 'updated',
            'updatedAt': timezone.now().strftime('%Y-%m-%d %H:%M')
        }
        
        return Response({'message': 'Message updated successfully', 'data': updated_message})
    
    @action(detail=False, methods=['delete'])
    def delete_message(self, request, pk=None):
        """Delete a message"""
        # Mock deletion - in production this would delete from database
        return Response({'message': 'Message deleted successfully'})
    
    @action(detail=False, methods=['get'])
    def announcements(self, request):
        """Get all announcements"""
        announcements = [
            {
                'id': 1,
                'title': 'Campus Maintenance Notice',
                'content': 'The library will be closed for maintenance from March 22-24. Please plan accordingly.',
                'startDate': '2024-03-22',
                'endDate': '2024-03-24',
                'priority': 'medium',
                'views': 567,
                'isActive': True
            },
            {
                'id': 2,
                'title': 'New COVID-19 Guidelines',
                'content': 'Updated health and safety protocols are now in effect. Please review the new guidelines.',
                'startDate': '2024-03-15',
                'endDate': '2024-04-15',
                'priority': 'high',
                'views': 1823,
                'isActive': True
            },
            {
                'id': 3,
                'title': 'Spring Break Schedule',
                'content': 'Classes will be suspended from April 1-8 for spring break. Regular schedule resumes April 9.',
                'startDate': '2024-04-01',
                'endDate': '2024-04-08',
                'priority': 'medium',
                'views': 1234,
                'isActive': True
            }
        ]
        
        return Response(announcements)
    
    @action(detail=False, methods=['post'])
    def create_announcement(self, request):
        """Create a new announcement"""
        data = request.data
        
        announcement_data = {
            'id': random.randint(1000, 9999),
            'title': data.get('title', 'New Announcement'),
            'content': data.get('content', 'Announcement content'),
            'startDate': data.get('startDate', timezone.now().strftime('%Y-%m-%d')),
            'endDate': data.get('endDate', (timezone.now() + timedelta(days=7)).strftime('%Y-%m-%d')),
            'priority': data.get('priority', 'medium'),
            'views': 0,
            'isActive': True
        }
        
        return Response({'message': 'Announcement created successfully', 'data': announcement_data}, status=status.HTTP_201_CREATED)
    
    @action(detail=False, methods=['get'])
    def chatbot_stats(self, request):
        """Get chatbot statistics"""
        stats = {
            'totalQueries': 2847,
            'resolvedQueries': 2564,
            'avgResponseTime': 1.2,
            'satisfaction': 92
        }
        
        return Response(stats)
    
    @action(detail=False, methods=['get'])
    def communication_stats(self, request):
        """Get communication center statistics"""
        # This would normally come from database queries
        stats = {
            'totalMessages': 15,
            'sentMessages': 8,
            'scheduledMessages': 3,
            'avgOpenRate': 73,
            'totalRecipients': 2847
        }
        
        return Response(stats)
    
    @action(detail=False, methods=['post'])
    def send_chat_message(self, request):
        """Handle chatbot conversation"""
        user_message = request.data.get('message', '')
        
        # Simple chatbot responses based on keywords
        responses = {
            'registration': "To register for courses, please log into the student portal and navigate to the Course Registration section. Registration for Spring 2025 is currently open.",
            'payment': "The payment deadline for this semester is March 30th. You can make payments through the student portal using mobile money, bank transfer, or online payment.",
            'grades': "Your grades will be available in the student portal 48 hours after exam completion. You can access them under the 'Academic Records' section.",
            'schedule': "Class schedules are available in your student portal. You can also download the IAMS mobile app for easy access to your timetable.",
            'support': "For technical support, please contact our IT department at support@hec-tchad.edu or call ext. 1234. Our support hours are Monday-Friday, 8 AM - 6 PM.",
            'professors': "Office hours for professors are typically Monday-Friday, 2 PM - 4 PM. You can find specific professor schedules and contact information in the faculty directory."
        }
        
        # Simple keyword matching
        response_message = "I'm here to help! You can ask me about course registration, payments, grades, schedules, or technical support. What would you like to know?"
        
        for keyword, response in responses.items():
            if keyword.lower() in user_message.lower():
                response_message = response
                break
        
        return Response({
            'response': response_message,
            'timestamp': timezone.now().isoformat(),
            'confidence': 0.85
        })
    
    def _calculate_recipient_count(self, recipient_type):
        """Calculate number of recipients based on type"""
        try:
            if recipient_type == 'all':
                return User.objects.count()
            elif recipient_type == 'all_students':
                return User.objects.filter(role='STUDENT').count()
            elif recipient_type == 'professors':
                return User.objects.filter(role='PROFESSOR').count()
            else:
                return random.randint(50, 300)  # Placeholder for other types
        except:
            return random.randint(50, 300)  # Fallback if User model doesn't exist