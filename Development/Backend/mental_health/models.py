from django.db import models
from django.contrib.auth import get_user_model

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
    is_free = models.BooleanField(default=True)
    rating = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return self.title

class MoodEntry(models.Model):
    MOOD_CHOICES = [
        (1, '😢 Very Sad'),
        (2, '😞 Sad'),
        (3, '😐 Neutral'),
        (4, '🙂 Happy'),
        (5, '😄 Very Happy'),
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
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='journal_entries')
    title = models.CharField(max_length=200)
    content = models.TextField()
    is_private = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
        verbose_name_plural = 'Journal Entries'
    
    def __str__(self):
        return self.title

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