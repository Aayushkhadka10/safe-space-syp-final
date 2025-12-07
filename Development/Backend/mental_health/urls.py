from django.urls import path
from . import views

urlpatterns = [
    # Resources
    path('resources/', views.ResourceListView.as_view(), name='resources'),
    path('resources/<int:pk>/', views.ResourceDetailView.as_view(), name='resource-detail'),
    
    # Mood Tracker
    path('mood-tracker/', views.MoodTrackerView.as_view(), name='mood-tracker'),
    path('mood-stats/', views.MoodStatsView.as_view(), name='mood-stats'),
    
    # Journal
    path('journal/', views.JournalView.as_view(), name='journal'),
    path('journal/<int:pk>/', views.JournalDetailView.as_view(), name='journal-detail'),
    
    # Therapists
    path('therapists/', views.TherapistListView.as_view(), name='therapists'),
    path('therapists/<int:pk>/', views.TherapistDetailView.as_view(), name='therapist-detail'),
    
    # Health check
    path('health/', views.HealthCheckView.as_view(), name='health-check'),
]