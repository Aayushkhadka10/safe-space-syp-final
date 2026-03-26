from rest_framework import serializers
from django.utils import timezone
from .models import (
    Resource, MoodEntry, JournalEntry, Therapist,
    VentPost, StatusPost, Session, Review, Notification,
    Conversation, Message, CallRecord,
)


def _time_ago(dt):
    diff = timezone.now() - dt
    seconds = diff.total_seconds()
    if seconds < 60:
        return 'Just now'
    minutes = int(seconds // 60)
    if minutes < 60:
        return f'{minutes}m ago'
    hours = int(minutes // 60)
    if hours < 24:
        return f'{hours}h ago'
    days = int(hours // 24)
    if days < 30:
        return f'{days}d ago'
    return dt.strftime('%b %d, %Y')


class ResourceSerializer(serializers.ModelSerializer):
    tags_list = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = '__all__'

    def get_tags_list(self, obj):
        if obj.tags:
            return [t.strip() for t in obj.tags.split(',') if t.strip()]
        return []


class MoodEntrySerializer(serializers.ModelSerializer):
    mood_display = serializers.CharField(source='get_mood_level_display', read_only=True)

    class Meta:
        model = MoodEntry
        fields = ['id', 'mood_level', 'mood_display', 'notes', 'date', 'created_at']
        read_only_fields = ['user', 'created_at']


class JournalEntrySerializer(serializers.ModelSerializer):
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = JournalEntry
        fields = ['id', 'title', 'content', 'mood_tag', 'is_private', 'created_at', 'updated_at', 'time_ago']
        read_only_fields = ['user', 'created_at', 'updated_at']

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class VentPostSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = VentPost
        fields = [
            'id', 'content', 'is_anonymous', 'display_name', 'author_name',
            'reactions_support', 'reactions_love', 'reactions_feel',
            'created_at', 'time_ago',
        ]
        read_only_fields = ['reactions_support', 'reactions_love', 'reactions_feel', 'created_at']

    def get_author_name(self, obj):
        if obj.is_anonymous:
            return 'Anonymous'
        return obj.display_name or (obj.user.get_full_name() if obj.user else 'User')

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class TherapistSerializer(serializers.ModelSerializer):
    specialization_display = serializers.CharField(source='get_specialization_display', read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Therapist
        fields = '__all__'


class StatusPostSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    author_initial = serializers.SerializerMethodField()
    mood_display = serializers.CharField(source='get_mood_display', read_only=True)
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = StatusPost
        fields = [
            'id', 'content', 'mood', 'mood_display', 'is_private', 'likes',
            'author_name', 'author_initial', 'created_at', 'time_ago',
        ]
        read_only_fields = ['likes', 'created_at']

    def get_author_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_author_initial(self, obj):
        name = obj.user.get_full_name() or obj.user.username
        return name[0].upper() if name else '?'

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ['id', 'session', 'therapist', 'rating', 'comment', 'user_name', 'created_at', 'time_ago']
        read_only_fields = ['user', 'created_at']

    def get_user_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class SessionSerializer(serializers.ModelSerializer):
    therapist_name = serializers.SerializerMethodField()
    therapist_specialization = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    has_review = serializers.SerializerMethodField()

    class Meta:
        model = Session
        fields = [
            'id', 'therapist', 'therapist_name', 'therapist_specialization',
            'date', 'time', 'duration_minutes', 'status', 'status_display',
            'notes', 'is_paid', 'amount', 'has_review', 'created_at', 'meet_link',
        ]
        read_only_fields = ['user', 'created_at', 'is_paid', 'amount', 'meet_link']

    def get_therapist_name(self, obj):
        return obj.therapist.name

    def get_therapist_specialization(self, obj):
        return obj.therapist.get_specialization_display()

    def get_has_review(self, obj):
        return hasattr(obj, 'review')


class CounselorSessionSerializer(serializers.ModelSerializer):
    """Session view from counselor's perspective -- includes patient info"""
    patient_name = serializers.SerializerMethodField()
    patient_email = serializers.SerializerMethodField()
    patient_initial = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    has_review = serializers.SerializerMethodField()
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = Session
        fields = [
            'id', 'patient_name', 'patient_email', 'patient_initial',
            'date', 'time', 'duration_minutes', 'status', 'status_display',
            'notes', 'is_paid', 'amount', 'has_review', 'created_at', 'time_ago',
            'meet_link',
        ]

    def get_patient_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_patient_email(self, obj):
        return obj.user.email

    def get_patient_initial(self, obj):
        name = obj.user.get_full_name() or obj.user.username
        return name[0].upper() if name else '?'

    def get_has_review(self, obj):
        return hasattr(obj, 'review')

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class TherapistProfileSerializer(serializers.ModelSerializer):
    """For counselor to create/update their own therapist profile"""
    specialization_display = serializers.CharField(source='get_specialization_display', read_only=True)
    average_rating = serializers.FloatField(read_only=True)
    review_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Therapist
        fields = [
            'id', 'name', 'specialization', 'specialization_display', 'bio',
            'experience_years', 'phone', 'email', 'location',
            'is_available', 'consultation_fee', 'profile_picture',
            'average_rating', 'review_count', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']


class NotificationSerializer(serializers.ModelSerializer):
    time_ago = serializers.SerializerMethodField()

    class Meta:
        model = Notification
        fields = ['id', 'type', 'title', 'message', 'is_read', 'link', 'created_at', 'time_ago']
        read_only_fields = ['created_at']

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.SerializerMethodField()
    sender_initial = serializers.SerializerMethodField()
    time_ago = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    call_info = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            'id', 'conversation', 'sender', 'sender_name', 'sender_initial',
            'content', 'message_type', 'call_record', 'call_info',
            'is_read', 'is_mine', 'created_at', 'time_ago',
        ]
        read_only_fields = ['sender', 'created_at', 'is_read']

    def get_sender_name(self, obj):
        return obj.sender.get_full_name() or obj.sender.username

    def get_sender_initial(self, obj):
        name = obj.sender.get_full_name() or obj.sender.username
        return name[0].upper() if name else '?'

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)

    def get_is_mine(self, obj):
        request = self.context.get('request')
        return request and obj.sender_id == request.user.id

    def get_call_info(self, obj):
        if obj.message_type != 'call' or not obj.call_record:
            return None
        c = obj.call_record
        dur = c.duration_seconds
        dur_str = ''
        if dur:
            m, s = divmod(dur, 60)
            dur_str = f'{m}m {s}s' if m else f'{s}s'
        return {
            'id': c.id,
            'call_type': c.call_type,
            'status': c.status,
            'duration': dur_str,
            'duration_seconds': dur,
        }


class ConversationSerializer(serializers.ModelSerializer):
    other_user = serializers.SerializerMethodField()
    last_message_text = serializers.SerializerMethodField()
    last_message_time = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()
    session_info = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            'id', 'session', 'other_user', 'last_message_text',
            'last_message_time', 'unread_count', 'session_info',
            'created_at', 'updated_at',
        ]

    def _get_other(self, obj):
        request = self.context.get('request')
        if not request:
            return None
        return obj.participants.exclude(id=request.user.id).first()

    def get_other_user(self, obj):
        other = self._get_other(obj)
        if not other:
            return None
        return {
            'id': other.id,
            'name': other.get_full_name() or other.username,
            'initial': (other.get_full_name() or other.username)[0].upper(),
            'role': getattr(other, 'role', 'user'),
        }

    def get_last_message_text(self, obj):
        msg = obj.last_message
        if msg:
            return msg.content[:80]
        return None

    def get_last_message_time(self, obj):
        msg = obj.last_message
        if msg:
            return _time_ago(msg.created_at)
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request:
            return 0
        return obj.messages.filter(is_read=False).exclude(sender=request.user).count()

    def get_session_info(self, obj):
        if not obj.session:
            return None
        s = obj.session
        return {
            'id': s.id,
            'date': str(s.date),
            'status': s.status,
            'therapist_name': s.therapist.name,
        }


class CallRecordSerializer(serializers.ModelSerializer):
    caller_name = serializers.SerializerMethodField()
    callee_name = serializers.SerializerMethodField()
    call_type_display = serializers.CharField(source='get_call_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    time_ago = serializers.SerializerMethodField()
    duration_display = serializers.SerializerMethodField()
    is_caller = serializers.SerializerMethodField()

    class Meta:
        model = CallRecord
        fields = [
            'id', 'conversation', 'session', 'caller', 'callee',
            'caller_name', 'callee_name', 'call_type', 'call_type_display',
            'status', 'status_display', 'caller_peer_id', 'callee_peer_id',
            'started_at', 'ended_at', 'duration_seconds', 'duration_display',
            'is_caller', 'created_at', 'time_ago',
        ]
        read_only_fields = ['caller', 'created_at']

    def get_caller_name(self, obj):
        return obj.caller.get_full_name() or obj.caller.username

    def get_callee_name(self, obj):
        return obj.callee.get_full_name() or obj.callee.username

    def get_time_ago(self, obj):
        return _time_ago(obj.created_at)

    def get_duration_display(self, obj):
        s = obj.duration_seconds
        if s < 60:
            return f'{s}s'
        m, sec = divmod(s, 60)
        if m < 60:
            return f'{m}m {sec}s'
        h, m = divmod(m, 60)
        return f'{h}h {m}m'

    def get_is_caller(self, obj):
        request = self.context.get('request')
        return request and obj.caller_id == request.user.id


class SessionRecordSerializer(serializers.ModelSerializer):
    """Full session record including messages, calls, review."""
    therapist_name = serializers.SerializerMethodField()
    therapist_specialization = serializers.SerializerMethodField()
    patient_name = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    has_review = serializers.SerializerMethodField()
    review_data = serializers.SerializerMethodField()
    messages = serializers.SerializerMethodField()
    calls = serializers.SerializerMethodField()
    conversation_id = serializers.SerializerMethodField()

    class Meta:
        model = Session
        fields = [
            'id', 'therapist_name', 'therapist_specialization', 'patient_name',
            'date', 'time', 'duration_minutes', 'status', 'status_display',
            'notes', 'is_paid', 'amount', 'has_review', 'review_data',
            'conversation_id', 'messages', 'calls', 'created_at',
        ]

    def get_therapist_name(self, obj):
        return obj.therapist.name

    def get_therapist_specialization(self, obj):
        return obj.therapist.get_specialization_display()

    def get_patient_name(self, obj):
        return obj.user.get_full_name() or obj.user.username

    def get_has_review(self, obj):
        return hasattr(obj, 'review')

    def get_review_data(self, obj):
        if hasattr(obj, 'review'):
            return {
                'rating': obj.review.rating,
                'comment': obj.review.comment,
                'created_at': obj.review.created_at.isoformat(),
            }
        return None

    def get_conversation_id(self, obj):
        if hasattr(obj, 'conversation'):
            return obj.conversation.id
        return None

    def get_messages(self, obj):
        if not hasattr(obj, 'conversation'):
            return []
        msgs = obj.conversation.messages.all()[:100]
        request = self.context.get('request')
        return MessageSerializer(msgs, many=True, context={'request': request}).data

    def get_calls(self, obj):
        call_records = obj.calls.all()
        request = self.context.get('request')
        return CallRecordSerializer(call_records, many=True, context={'request': request}).data
