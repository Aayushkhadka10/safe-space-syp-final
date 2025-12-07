from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import Resource, MoodEntry, JournalEntry, Therapist
from .serializers import (
    ResourceSerializer, 
    MoodEntrySerializer, 
    JournalEntrySerializer, 
    TherapistSerializer
)

# Resource Views
class ResourceListView(generics.ListAPIView):
    """List all mental health resources"""
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    permission_classes = [permissions.AllowAny]

class ResourceDetailView(generics.RetrieveAPIView):
    """Get single resource details"""
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    permission_classes = [permissions.AllowAny]

# Mood Tracker Views
class MoodTrackerView(generics.ListCreateAPIView):
    """Create and list mood entries"""
    serializer_class = MoodEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return MoodEntry.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class MoodStatsView(APIView):
    """Get mood statistics"""
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request):
        entries = MoodEntry.objects.filter(user=request.user)
        # Add your statistics logic here
        return Response({
            "total_entries": entries.count(),
            "average_mood": 3.5,  # Calculate actual average
            "message": "Mood statistics endpoint"
        })

# Journal Views
class JournalView(generics.ListCreateAPIView):
    """Create and list journal entries"""
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return JournalEntry.objects.filter(user=self.request.user)
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class JournalDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Get, update, or delete a journal entry"""
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return JournalEntry.objects.filter(user=self.request.user)

# Therapist Views
class TherapistListView(generics.ListAPIView):
    """List all therapists"""
    queryset = Therapist.objects.all()
    serializer_class = TherapistSerializer
    permission_classes = [permissions.AllowAny]

class TherapistDetailView(generics.RetrieveAPIView):
    """Get single therapist details"""
    queryset = Therapist.objects.all()
    serializer_class = TherapistSerializer
    permission_classes = [permissions.AllowAny]

# Health Check View
class HealthCheckView(APIView):
    """API health check"""
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        return Response({
            "status": "healthy",
            "service": "SafeSpace Mental Health API",
            "version": "1.0.0",
            "endpoints": {
                "resources": "/api/resources/",
                "mood_tracker": "/api/mood-tracker/",
                "journal": "/api/journal/",
                "therapists": "/api/therapists/"
            }
        })