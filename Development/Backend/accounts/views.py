from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from .models import User
from .serializers import (
    UserRegistrationSerializer, 
    UserSerializer, 
    UserProfileSerializer,
    CounselorProfileSerializer,
    LoginSerializer
)

# ============ AUTHENTICATION VIEWS ============

class RegisterView(generics.CreateAPIView):
    """User Registration"""
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]

class LoginView(APIView):
    """User Login with JWT"""
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        
        if serializer.is_valid():
            username = serializer.validated_data['username']
            password = serializer.validated_data['password']
            
            user = authenticate(username=username, password=password)
            
            if user:
                refresh = RefreshToken.for_user(user)
                return Response({
                    'refresh': str(refresh),
                    'access': str(refresh.access_token),
                    'user': UserSerializer(user).data,
                    'message': 'Login successful'
                })
            
            return Response(
                {'error': 'Invalid username or password'}, 
                status=status.HTTP_401_UNAUTHORIZED
            )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LogoutView(APIView):
    """User Logout"""
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request):
        try:
            refresh_token = request.data.get("refresh_token")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
                return Response(
                    {'message': 'Logout successful'}, 
                    status=status.HTTP_205_RESET_CONTENT
                )
            return Response(
                {'error': 'Refresh token required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )

# ============ PROFILE VIEWS ============

class UserProfileView(generics.RetrieveUpdateAPIView):
    """Get or Update User Profile"""
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user

class CounselorProfileView(generics.RetrieveUpdateAPIView):
    """Counselor Profile View"""
    serializer_class = CounselorProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_object(self):
        return self.request.user

# ============ UTILITY VIEWS ============

class HealthCheckView(APIView):
    """API Health Check"""
    permission_classes = [permissions.AllowAny]
    
    def get(self, request):
        return Response({
            "status": "success",
            "service": "SafeSpace Backend API",
            "version": "1.0.0",
            "message": "API is running smoothly!",
            "endpoints": {
                "auth": {
                    "register": "/api/auth/register/",
                    "login": "/api/auth/login/",
                    "profile": "/api/auth/profile/",
                    "refresh_token": "/api/auth/token/refresh/",
                    "logout": "/api/auth/logout/"
                },
                "mental_health": {
                    "resources": "/api/resources/",
                    "mood_tracker": "/api/mood-tracker/",
                    "journal": "/api/journal/",
                    "therapists": "/api/therapists/",
                    "health_check": "/api/health/"
                }
            }
        })