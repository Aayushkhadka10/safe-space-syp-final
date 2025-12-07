from django.contrib import admin
from .models import Resource, MoodEntry, JournalEntry, Therapist

@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ['title', 'category', 'is_free', 'rating', 'created_at']
    list_filter = ['category', 'is_free']
    search_fields = ['title', 'description']

@admin.register(MoodEntry)
class MoodEntryAdmin(admin.ModelAdmin):
    list_display = ['user', 'mood_level', 'date', 'created_at']
    list_filter = ['mood_level', 'date']
    search_fields = ['user__username', 'notes']

@admin.register(JournalEntry)
class JournalEntryAdmin(admin.ModelAdmin):
    list_display = ['user', 'title', 'is_private', 'created_at']
    list_filter = ['is_private', 'created_at']
    search_fields = ['title', 'content', 'user__username']

@admin.register(Therapist)
class TherapistAdmin(admin.ModelAdmin):
    list_display = ['name', 'specialization', 'experience_years', 'is_available', 'consultation_fee']
    list_filter = ['specialization', 'is_available']
    search_fields = ['name', 'bio', 'location']