from rest_framework import serializers
from .models import Resource, MoodEntry, JournalEntry, Therapist

class ResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resource
        fields = '__all__'

class MoodEntrySerializer(serializers.ModelSerializer):
    mood_display = serializers.CharField(source='get_mood_level_display', read_only=True)
    
    class Meta:
        model = MoodEntry
        fields = ['id', 'mood_level', 'mood_display', 'notes', 'date', 'created_at']
        read_only_fields = ['user', 'created_at']

class JournalEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = JournalEntry
        fields = ['id', 'title', 'content', 'is_private', 'created_at', 'updated_at']
        read_only_fields = ['user', 'created_at', 'updated_at']

class TherapistSerializer(serializers.ModelSerializer):
    specialization_display = serializers.CharField(source='get_specialization_display', read_only=True)
    
    class Meta:
        model = Therapist
        fields = '__all__'