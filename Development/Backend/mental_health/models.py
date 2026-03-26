from django.db import models
from django.contrib.auth import get_user_model
from django.core.validators import MinValueValidator, MaxValueValidator

User = get_user_model()


class Resource(models.Model):
    CATEGORY_CHOICES = [
        ('article', 'Article'),
        ('video', 'Video'),
        ('podcast', 'Podcast'),
        ('app', 'App'),
        ('book', 'Book'),
        ('website', 'Website'),
    ]

    title = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    url = models.URLField()
    thumbnail = models.ImageField(upload_to='resources/', null=True, blank=True)
    tags = models.CharField(max_length=300, blank=True, default='')
    is_free = models.BooleanField(default=True)
    rating = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class MoodEntry(models.Model):
    MOOD_CHOICES = [
        (1, 'Very Sad'),
        (2, 'Sad'),
        (3, 'Neutral'),
        (4, 'Happy'),
        (5, 'Very Happy'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='mood_entries')
    mood_level = models.IntegerField(choices=MOOD_CHOICES)
    notes = models.TextField(blank=True, null=True)
    date = models.DateField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} - {self.get_mood_level_display()}"


class JournalEntry(models.Model):
    MOOD_TAGS = [
        ('grateful', 'Grateful'),
        ('anxious', 'Anxious'),
        ('happy', 'Happy'),
        ('sad', 'Sad'),
        ('reflective', 'Reflective'),
        ('stressed', 'Stressed'),
        ('calm', 'Calm'),
        ('hopeful', 'Hopeful'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='journal_entries')
    title = models.CharField(max_length=200)
    content = models.TextField()
    mood_tag = models.CharField(max_length=20, choices=MOOD_TAGS, blank=True, default='')
    is_private = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Journal Entries'

    def __str__(self):
        return self.title


class VentPost(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='vent_posts')
    content = models.TextField()
    is_anonymous = models.BooleanField(default=True)
    display_name = models.CharField(max_length=100, blank=True, default='')
    reactions_support = models.PositiveIntegerField(default=0)
    reactions_love = models.PositiveIntegerField(default=0)
    reactions_feel = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        name = 'Anonymous' if self.is_anonymous else (self.display_name or 'User')
        return f"{name}: {self.content[:50]}"


class Therapist(models.Model):
    SPECIALIZATION_CHOICES = [
        ('anxiety', 'Anxiety'),
        ('depression', 'Depression'),
        ('trauma', 'Trauma'),
        ('relationship', 'Relationship'),
        ('addiction', 'Addiction'),
        ('child', 'Child Psychology'),
        ('general', 'General Counseling'),
    ]

    user = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='therapist_profile')
    name = models.CharField(max_length=100)
    specialization = models.CharField(max_length=20, choices=SPECIALIZATION_CHOICES)
    bio = models.TextField()
    experience_years = models.IntegerField()
    phone = models.CharField(max_length=15)
    email = models.EmailField()
    location = models.CharField(max_length=200)
    is_available = models.BooleanField(default=True)
    consultation_fee = models.DecimalField(max_digits=8, decimal_places=2)
    profile_picture = models.ImageField(upload_to='therapists/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    @property
    def average_rating(self):
        avg = self.reviews.aggregate(avg=models.Avg('rating'))['avg']
        return round(avg, 1) if avg else 0.0

    @property
    def review_count(self):
        return self.reviews.count()


class StatusPost(models.Model):
    MOOD_CHOICES = [
        ('great', 'Feeling Great'),
        ('good', 'Feeling Good'),
        ('okay', 'Doing Okay'),
        ('low', 'Feeling Low'),
        ('struggling', 'Struggling'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='status_posts')
    content = models.TextField()
    mood = models.CharField(max_length=20, choices=MOOD_CHOICES, blank=True, default='')
    is_private = models.BooleanField(default=False)
    likes = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        vis = 'Private' if self.is_private else 'Public'
        return f"{self.user.username} ({vis}): {self.content[:50]}"


class Session(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions')
    therapist = models.ForeignKey(Therapist, on_delete=models.CASCADE, related_name='sessions')
    date = models.DateField()
    time = models.TimeField()
    duration_minutes = models.PositiveIntegerField(default=60)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True, default='')
    is_paid = models.BooleanField(default=False)
    amount = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    meet_link = models.URLField(max_length=500, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-date', '-time']

    def __str__(self):
        return f"{self.user.username} -> {self.therapist.name} on {self.date}"


class Review(models.Model):
    session = models.OneToOneField(Session, on_delete=models.CASCADE, related_name='review')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviews_given')
    therapist = models.ForeignKey(Therapist, on_delete=models.CASCADE, related_name='reviews')
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} rated {self.therapist.name}: {self.rating}/5"


class Conversation(models.Model):
    session = models.OneToOneField(
        'Session', on_delete=models.CASCADE, related_name='conversation',
        null=True, blank=True,
    )
    participants = models.ManyToManyField(User, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        names = ', '.join(u.username for u in self.participants.all()[:3])
        return f"Conversation ({names})"

    @property
    def last_message(self):
        return self.messages.order_by('-created_at').first()


class Message(models.Model):
    MSG_TYPE_CHOICES = [
        ('text', 'Text'),
        ('call', 'Call Record'),
    ]

    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    content = models.TextField()
    message_type = models.CharField(max_length=10, choices=MSG_TYPE_CHOICES, default='text')
    call_record = models.ForeignKey('CallRecord', on_delete=models.SET_NULL, null=True, blank=True, related_name='chat_message')
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.sender.username}: {self.content[:50]}"


class CallRecord(models.Model):
    CALL_TYPE_CHOICES = [
        ('audio', 'Audio Call'),
        ('video', 'Video Call'),
    ]
    CALL_STATUS_CHOICES = [
        ('ringing', 'Ringing'),
        ('active', 'Active'),
        ('completed', 'Completed'),
        ('missed', 'Missed'),
        ('declined', 'Declined'),
    ]

    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='calls')
    session = models.ForeignKey(Session, on_delete=models.SET_NULL, null=True, blank=True, related_name='calls')
    caller = models.ForeignKey(User, on_delete=models.CASCADE, related_name='calls_made')
    callee = models.ForeignKey(User, on_delete=models.CASCADE, related_name='calls_received')
    call_type = models.CharField(max_length=10, choices=CALL_TYPE_CHOICES)
    status = models.CharField(max_length=12, choices=CALL_STATUS_CHOICES, default='ringing')
    caller_peer_id = models.CharField(max_length=100, blank=True, default='')
    callee_peer_id = models.CharField(max_length=100, blank=True, default='')
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.get_call_type_display()} — {self.caller.username} → {self.callee.username} ({self.status})"


class Notification(models.Model):
    TYPE_CHOICES = [
        ('session_booked', 'Session Booked'),
        ('session_confirmed', 'Session Confirmed'),
        ('session_cancelled', 'Session Cancelled'),
        ('session_reminder', 'Session Reminder'),
        ('vent_reply', 'Vent Reply'),
        ('status_like', 'Status Liked'),
        ('system', 'System'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='system')
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    link = models.CharField(max_length=300, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username}: {self.title}"