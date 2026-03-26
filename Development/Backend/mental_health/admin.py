from django.contrib import admin
from .models import (
    Resource, MoodEntry, JournalEntry, Therapist,
    VentPost, StatusPost, Session, Review, Notification,
    Conversation, Message, CallRecord,
)


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ['title', 'category', 'is_free', 'rating', 'created_at']
    list_filter = ['category', 'is_free']
    search_fields = ['title', 'description', 'tags']


@admin.register(MoodEntry)
class MoodEntryAdmin(admin.ModelAdmin):
    list_display = ['user', 'mood_level', 'date', 'created_at']
    list_filter = ['mood_level', 'date']
    search_fields = ['user__username', 'notes']


@admin.register(JournalEntry)
class JournalEntryAdmin(admin.ModelAdmin):
    list_display = ['user', 'title', 'mood_tag', 'is_private', 'created_at']
    list_filter = ['is_private', 'mood_tag', 'created_at']
    search_fields = ['title', 'content', 'user__username']


@admin.register(Therapist)
class TherapistAdmin(admin.ModelAdmin):
    list_display = ['name', 'specialization', 'experience_years', 'is_available', 'consultation_fee']
    list_filter = ['specialization', 'is_available']
    search_fields = ['name', 'bio', 'location']


@admin.register(VentPost)
class VentPostAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'is_anonymous', 'created_at']
    list_filter = ['is_anonymous', 'created_at']


@admin.register(StatusPost)
class StatusPostAdmin(admin.ModelAdmin):
    list_display = ['user', 'mood', 'is_private', 'likes', 'created_at']
    list_filter = ['mood', 'is_private', 'created_at']
    search_fields = ['content', 'user__username']


@admin.register(Session)
class SessionAdmin(admin.ModelAdmin):
    list_display = ['user', 'therapist', 'date', 'time', 'status', 'is_paid']
    list_filter = ['status', 'is_paid', 'date']
    search_fields = ['user__username', 'therapist__name']


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['user', 'therapist', 'rating', 'created_at']
    list_filter = ['rating', 'created_at']
    search_fields = ['user__username', 'therapist__name', 'comment']


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ['user', 'type', 'title', 'is_read', 'created_at']
    list_filter = ['type', 'is_read', 'created_at']
    search_fields = ['user__username', 'title', 'message']


class MessageInline(admin.TabularInline):
    model = Message
    extra = 0
    readonly_fields = ['sender', 'content', 'is_read', 'created_at']


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'session', 'created_at', 'updated_at']
    inlines = [MessageInline]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ['sender', 'conversation', 'is_read', 'created_at']
    list_filter = ['is_read', 'created_at']
    search_fields = ['sender__username', 'content']


@admin.register(CallRecord)
class CallRecordAdmin(admin.ModelAdmin):
    list_display = ['caller', 'callee', 'call_type', 'status', 'duration_seconds', 'created_at']
    list_filter = ['call_type', 'status', 'created_at']
    search_fields = ['caller__username', 'callee__username']
