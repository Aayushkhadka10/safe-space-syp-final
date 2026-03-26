from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.db.models import Count, Avg
from .models import User
from .serializers import (
    UserRegistrationSerializer,
    UserSerializer,
    UserProfileSerializer,
    SettingsSerializer,
    CounselorProfileSerializer,
    LoginSerializer,
)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip()
        username = request.data.get('username', '').strip()
        password = request.data.get('password', '')

        if email and not username:
            try:
                username = User.objects.get(email=email).username
            except User.DoesNotExist:
                return Response({'error': 'No account found with this email'},
                                status=status.HTTP_401_UNAUTHORIZED)

        if not username or not password:
            return Response({'error': 'Username/email and password are required'},
                            status=status.HTTP_400_BAD_REQUEST)

        user = authenticate(username=username, password=password)
        if user:
            refresh = RefreshToken.for_user(user)
            return Response({
                'refresh': str(refresh),
                'access': str(refresh.access_token),
                'user': UserSerializer(user).data,
                'message': 'Login successful',
            })
        return Response({'error': 'Invalid credentials'},
                        status=status.HTTP_401_UNAUTHORIZED)


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh_token')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
                return Response({'message': 'Logout successful'},
                                status=status.HTTP_205_RESET_CONTENT)
            return Response({'error': 'Refresh token required'},
                            status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)},
                            status=status.HTTP_400_BAD_REQUEST)


class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class UserSettingsView(generics.RetrieveUpdateAPIView):
    serializer_class = SettingsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class DashboardView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        from mental_health.models import VentPost, MoodEntry, JournalEntry, Session, StatusPost, Notification

        vent_count = VentPost.objects.filter(user=user).count()
        journal_count = JournalEntry.objects.filter(user=user).count()
        mood_entries = MoodEntry.objects.filter(user=user)
        mood_count = mood_entries.count()
        avg_mood = mood_entries.aggregate(avg=Avg('mood_level'))['avg']
        session_count = Session.objects.filter(user=user).count()
        status_count = StatusPost.objects.filter(user=user).count()
        unread_notifs = Notification.objects.filter(user=user, is_read=False).count()

        recent_vents = VentPost.objects.filter(user=user).order_by('-created_at')[:5]
        recent_journals = JournalEntry.objects.filter(user=user).order_by('-created_at')[:5]

        data = {
            'user': UserSerializer(user).data,
            'stats': {
                'vent_count': vent_count,
                'journal_count': journal_count,
                'mood_count': mood_count,
                'avg_mood': round(avg_mood, 1) if avg_mood else None,
                'session_count': session_count,
                'status_count': status_count,
                'unread_notifs': unread_notifs,
            },
            'recent_vents': [
                {'id': v.id, 'content': v.content[:100], 'created_at': v.created_at}
                for v in recent_vents
            ],
            'recent_journals': [
                {'id': j.id, 'title': j.title, 'created_at': j.created_at}
                for j in recent_journals
            ],
        }

        if user.role == 'admin':
            data['admin_stats'] = {
                'total_users': User.objects.count(),
                'total_counselors': User.objects.filter(role='counselor').count(),
                'total_vents': VentPost.objects.count(),
                'total_journals': JournalEntry.objects.count(),
            }

        if user.role == 'counselor':
            from mental_health.models import Review
            try:
                therapist = user.therapist_profile
                c_sessions = Session.objects.filter(therapist=therapist)
                data['counselor_stats'] = {
                    'pending_sessions': c_sessions.filter(status='pending').count(),
                    'confirmed_sessions': c_sessions.filter(status='confirmed').count(),
                    'completed_sessions': c_sessions.filter(status='completed').count(),
                    'total_reviews': Review.objects.filter(therapist=therapist).count(),
                    'has_profile': True,
                }
            except Exception:
                data['counselor_stats'] = {'has_profile': False}

        return Response(data)


class CounselorProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = CounselorProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'status': 'success',
            'service': 'SafeSpace Backend API',
            'version': '1.0.0',
        })
