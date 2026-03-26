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
    path('therapists/<int:pk>/reviews/', views.TherapistReviewsView.as_view(), name='therapist-reviews'),

    # Vent Wall
    path('vents/', views.VentPostListCreateView.as_view(), name='vent-list-create'),
    path('vents/<int:pk>/react/<str:reaction_type>/', views.VentPostReactView.as_view(), name='vent-react'),

    # Status Posts
    path('status/', views.StatusPostListCreateView.as_view(), name='status-list-create'),
    path('status/<int:pk>/like/', views.StatusPostLikeView.as_view(), name='status-like'),

    # Sessions / Appointments
    path('sessions/', views.SessionListCreateView.as_view(), name='session-list-create'),
    path('sessions/<int:pk>/', views.SessionDetailView.as_view(), name='session-detail'),
    path('sessions/<int:pk>/cancel/', views.SessionCancelView.as_view(), name='session-cancel'),
    path('sessions/<int:pk>/pay/initiate/', views.KhaltiInitiateView.as_view(), name='khalti-initiate'),
    path('sessions/pay/verify/', views.KhaltiVerifyView.as_view(), name='khalti-verify'),

    # Reviews
    path('reviews/', views.ReviewCreateView.as_view(), name='review-create'),

    # Notifications
    path('notifications/', views.NotificationListView.as_view(), name='notification-list'),
    path('notifications/unread-count/', views.NotificationUnreadCountView.as_view(), name='notification-unread'),
    path('notifications/mark-all-read/', views.NotificationMarkAllReadView.as_view(), name='notification-mark-all'),
    path('notifications/<int:pk>/read/', views.NotificationMarkReadView.as_view(), name='notification-read'),

    # Counselor-specific
    path('counselor/profile/', views.CounselorProfileSetupView.as_view(), name='counselor-profile'),
    path('counselor/dashboard/', views.CounselorDashboardView.as_view(), name='counselor-dashboard'),
    path('counselor/sessions/', views.CounselorSessionsListView.as_view(), name='counselor-sessions'),
    path('counselor/sessions/<int:pk>/confirm/', views.CounselorSessionConfirmView.as_view(), name='counselor-session-confirm'),
    path('counselor/sessions/<int:pk>/meet-link/', views.CounselorSessionMeetLinkView.as_view(), name='counselor-session-meet-link'),
    path('counselor/sessions/<int:pk>/start/', views.CounselorSessionStartView.as_view(), name='counselor-session-start'),
    path('counselor/sessions/<int:pk>/complete/', views.CounselorSessionCompleteView.as_view(), name='counselor-session-complete'),
    path('counselor/vents/', views.CounselorVentsView.as_view(), name='counselor-vents'),

    # Messaging
    path('messages/conversations/', views.ConversationListView.as_view(), name='conversation-list'),
    path('messages/conversations/<int:pk>/', views.ConversationMessagesView.as_view(), name='conversation-messages'),
    path('messages/conversations/<int:pk>/read/', views.ConversationMarkReadView.as_view(), name='conversation-mark-read'),
    path('messages/conversations/<int:pk>/calls/', views.ConversationCallsView.as_view(), name='conversation-calls'),
    path('messages/unread-count/', views.UnreadMessagesCountView.as_view(), name='messages-unread'),

    # Calls
    path('calls/initiate/', views.CallInitiateView.as_view(), name='call-initiate'),
    path('calls/incoming/', views.IncomingCallView.as_view(), name='call-incoming'),
    path('calls/<int:pk>/', views.CallStatusView.as_view(), name='call-status'),
    path('calls/<int:pk>/answer/', views.CallAnswerView.as_view(), name='call-answer'),
    path('calls/<int:pk>/decline/', views.CallDeclineView.as_view(), name='call-decline'),
    path('calls/<int:pk>/end/', views.CallEndView.as_view(), name='call-end'),

    # Session Record
    path('sessions/<int:pk>/record/', views.SessionRecordView.as_view(), name='session-record'),

    # Health check
    path('health/', views.HealthCheckView.as_view(), name='health-check'),
]
