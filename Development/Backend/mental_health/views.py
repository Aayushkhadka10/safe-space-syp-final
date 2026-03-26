import logging
import re
import uuid
import requests as http_requests

from django.conf import settings as django_settings
from django.shortcuts import get_object_or_404
from django.db.models import Q, Avg
from django.utils import timezone
from rest_framework import generics, permissions, status, filters
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import (
    Resource, MoodEntry, JournalEntry, Therapist,
    VentPost, StatusPost, Session, Review, Notification,
    Conversation, Message, CallRecord,
)
from .serializers import (
    ResourceSerializer, MoodEntrySerializer, JournalEntrySerializer,
    TherapistSerializer, VentPostSerializer, StatusPostSerializer,
    SessionSerializer, CounselorSessionSerializer, TherapistProfileSerializer,
    ReviewSerializer, NotificationSerializer,
    ConversationSerializer, MessageSerializer,
    CallRecordSerializer, SessionRecordSerializer,
)

logger = logging.getLogger(__name__)


def _normalize_meet_link(raw):
    """Return cleaned Google Meet URL or None if invalid."""
    if raw is None:
        return ''
    url = (raw or '').strip()
    if not url:
        return ''
    if len(url) > 500:
        return None
    if not url.startswith('https://'):
        return None
    if 'meet.google.com' not in url:
        return None
    return url


def _get_or_create_conversation(session_obj):
    """Create a conversation for a session if one doesn't already exist."""
    if hasattr(session_obj, 'conversation'):
        return session_obj.conversation
    convo = Conversation.objects.create(session=session_obj)
    convo.participants.add(session_obj.user)
    if session_obj.therapist.user:
        convo.participants.add(session_obj.therapist.user)
    return convo


def _create_call_chat_message(call):
    """Insert a call-record message into the conversation chat."""
    if not call.conversation:
        return
    type_label = 'Video' if call.call_type == 'video' else 'Audio'
    if call.status == 'completed' and call.duration_seconds:
        m, s = divmod(call.duration_seconds, 60)
        dur = f'{m}m {s}s' if m else f'{s}s'
        content = f'{type_label} call · {dur}'
    elif call.status == 'missed':
        content = f'Missed {type_label.lower()} call'
    elif call.status == 'declined':
        content = f'{type_label} call declined'
    else:
        content = f'{type_label} call ended'
    Message.objects.create(
        conversation=call.conversation,
        sender=call.caller,
        content=content,
        message_type='call',
        call_record=call,
    )


# ─── Resources ──────────────────────────────────────────────
class ResourceListView(generics.ListAPIView):
    serializer_class = ResourceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Resource.objects.all()
        q = self.request.query_params.get('q')
        category = self.request.query_params.get('category')
        tag = self.request.query_params.get('tag')
        if q:
            qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q))
        if category:
            qs = qs.filter(category=category)
        if tag:
            qs = qs.filter(tags__icontains=tag)
        return qs


class ResourceDetailView(generics.RetrieveAPIView):
    queryset = Resource.objects.all()
    serializer_class = ResourceSerializer
    permission_classes = [permissions.AllowAny]


# ─── Mood Tracker ───────────────────────────────────────────
class MoodTrackerView(generics.ListCreateAPIView):
    serializer_class = MoodEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return MoodEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class MoodStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        entries = MoodEntry.objects.filter(user=request.user)
        total = entries.count()
        avg = entries.aggregate(avg=Avg('mood_level'))['avg']
        distribution = {}
        for level in range(1, 6):
            distribution[str(level)] = entries.filter(mood_level=level).count()

        last_7 = entries[:7]
        recent = [
            {'date': e.date.isoformat(), 'mood_level': e.mood_level, 'notes': e.notes or ''}
            for e in last_7
        ]
        return Response({
            'total_entries': total,
            'average_mood': round(avg, 1) if avg else None,
            'distribution': distribution,
            'recent': recent,
        })


# ─── Journal ────────────────────────────────────────────────
class JournalView(generics.ListCreateAPIView):
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return JournalEntry.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class JournalDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = JournalEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return JournalEntry.objects.filter(user=self.request.user)


# ─── Therapists ─────────────────────────────────────────────
class TherapistListView(generics.ListAPIView):
    serializer_class = TherapistSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        qs = Therapist.objects.all()
        q = self.request.query_params.get('q')
        spec = self.request.query_params.get('specialization')
        available = self.request.query_params.get('available')
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(bio__icontains=q))
        if spec:
            qs = qs.filter(specialization=spec)
        if available == 'true':
            qs = qs.filter(is_available=True)
        return qs


class TherapistDetailView(generics.RetrieveAPIView):
    queryset = Therapist.objects.all()
    serializer_class = TherapistSerializer
    permission_classes = [permissions.AllowAny]


# ─── Vent Wall ──────────────────────────────────────────────
class VentPostListCreateView(generics.ListCreateAPIView):
    queryset = VentPost.objects.all()
    serializer_class = VentPostSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        user = self.request.user if self.request.user.is_authenticated else None
        is_anonymous = self.request.data.get('is_anonymous', True)
        display_name = ''
        if not is_anonymous and user:
            display_name = user.get_full_name() or user.username
        serializer.save(user=user, display_name=display_name)


class VentPostReactView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, pk, reaction_type):
        post = get_object_or_404(VentPost, pk=pk)
        field_map = {
            'support': 'reactions_support',
            'love': 'reactions_love',
            'feel': 'reactions_feel',
        }
        field = field_map.get(reaction_type)
        if not field:
            return Response({'error': 'Invalid reaction type'}, status=status.HTTP_400_BAD_REQUEST)
        setattr(post, field, getattr(post, field) + 1)
        post.save(update_fields=[field])
        return Response(VentPostSerializer(post).data)


# ─── Status Posts ───────────────────────────────────────────
class StatusPostListCreateView(generics.ListCreateAPIView):
    serializer_class = StatusPostSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        view = self.request.query_params.get('view', 'global')
        if view == 'mine':
            return StatusPost.objects.filter(user=user)
        return StatusPost.objects.filter(Q(is_private=False) | Q(user=user))

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class StatusPostLikeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        post = get_object_or_404(StatusPost, pk=pk)
        post.likes += 1
        post.save(update_fields=['likes'])
        return Response(StatusPostSerializer(post).data)


# ─── Sessions / Appointments ────────────────────────────────
class SessionListCreateView(generics.ListCreateAPIView):
    serializer_class = SessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Session.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        therapist = serializer.validated_data['therapist']
        serializer.save(
            user=self.request.user,
            amount=therapist.consultation_fee,
        )
        Notification.objects.create(
            user=self.request.user,
            type='session_booked',
            title='Session Booked',
            message=f'Your session with {therapist.name} has been booked.',
            link='/sessions',
        )
        if therapist.user:
            patient = self.request.user.get_full_name() or self.request.user.username
            Notification.objects.create(
                user=therapist.user,
                type='session_booked',
                title='New Session Request',
                message=f'{patient} has booked a session with you on {serializer.validated_data["date"]}.',
                link='/counselor/sessions',
            )


class SessionDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = SessionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Session.objects.filter(user=self.request.user)


class SessionCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        session = get_object_or_404(Session, pk=pk, user=request.user)
        if session.status in ('completed', 'cancelled'):
            return Response({'error': 'Cannot cancel this session'}, status=status.HTTP_400_BAD_REQUEST)
        session.status = 'cancelled'
        session.save(update_fields=['status'])
        Notification.objects.create(
            user=request.user,
            type='session_cancelled',
            title='Session Cancelled',
            message=f'Your session with {session.therapist.name} has been cancelled.',
            link='/sessions',
        )
        if session.therapist.user:
            patient = request.user.get_full_name() or request.user.username
            Notification.objects.create(
                user=session.therapist.user,
                type='session_cancelled',
                title='Session Cancelled',
                message=f'{patient} cancelled their session on {session.date}.',
                link='/counselor/sessions',
            )
        return Response(SessionSerializer(session).data)


def _khalti_auth_headers():
    """Khalti KPG-2 ePayment API auth header.

    Spec: https://docs.khalti.com/khalti-epayment/
    Use `live_secret_key` from test-admin.khalti.com (sandbox) or admin.khalti.com (production).
    Examples use: Authorization: key <live_secret_key>
    """
    sk = django_settings.KHALTI_SECRET_KEY
    return {
        'Authorization': f'key {sk}',
        'Content-Type': 'application/json',
    }


def _khalti_error_message(data):
    """Best-effort message from Khalti JSON error body (field errors are nested lists)."""
    if not isinstance(data, dict):
        return 'Khalti request failed'
    if data.get('detail'):
        return str(data['detail'])
    if data.get('error_key'):
        return str(data.get('message') or data['error_key'])
    if data.get('message'):
        return str(data['message'])
    errs = data.get('non_field_errors')
    if isinstance(errs, list) and errs:
        return str(errs[0])
    for _field, messages in data.items():
        if _field in ('error_key', 'status_code'):
            continue
        if isinstance(messages, list) and messages:
            return str(messages[0])
        if isinstance(messages, str):
            return messages
    return 'Khalti request failed'


class KhaltiInitiateView(APIView):
    """POST /epayment/initiate/ — server-side payment init per Khalti KPG-2.

    https://docs.khalti.com/khalti-epayment/
    Sandbox: https://dev.khalti.com/api/v2/epayment/initiate/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if not django_settings.KHALTI_SECRET_KEY:
            return Response(
                {
                    'error': 'Khalti is not configured. Set KHALTI_SECRET_KEY in your .env (test key from Khalti dashboard).',
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        session = get_object_or_404(Session, pk=pk, user=request.user)
        if session.is_paid:
            logger.warning('Khalti initiate: session %s already paid', pk)
            return Response(
                {'error': 'Already paid', 'code': 'already_paid'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if session.status != 'confirmed':
            logger.warning(
                'Khalti initiate: session %s status=%s (need confirmed)',
                pk,
                session.status,
            )
            return Response(
                {
                    'error': 'Payment can only be made after the counselor has confirmed the session.',
                    'code': 'session_not_confirmed',
                    'session_status': session.status,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        amount_paisa = int(session.amount * 100)
        # Khalti: "Amount should be greater than Rs. 10, that is 1000 paisa" — strictly > 1000 paisa
        if amount_paisa <= 1000:
            logger.warning(
                'Khalti initiate: session %s amount_paisa=%s too low',
                pk,
                amount_paisa,
            )
            return Response(
                {
                    'error': 'Khalti requires more than Rs. 10 (1000 paisa). '
                    'Set the counselor consultation fee to at least Rs. 11.',
                    'code': 'amount_below_khalti_minimum',
                    'amount_paisa': amount_paisa,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        order_id = f"session-{session.pk}-{uuid.uuid4().hex[:8]}"
        frontend_url = django_settings.FRONTEND_URL

        # return_url: Khalti appends ?pidx=&status=&… (see doc "Payment Success Callback")
        payload = {
            "return_url": f"{frontend_url}/payment/verify",
            "website_url": frontend_url,
            "amount": amount_paisa,
            "purchase_order_id": order_id,
            "purchase_order_name": f"Counseling session with {session.therapist.name}",
            "customer_info": {
                "name": (request.user.get_full_name() or request.user.username)[:120],
                "email": request.user.email or "",
                # Sandbox test wallets: 9800000000–9800000005, MPIN 1111, OTP 987654 (doc)
                "phone": "9800000001",
            },
            "merchant_extra": str(session.pk),
        }

        try:
            resp = http_requests.post(
                f"{django_settings.KHALTI_API_URL}/epayment/initiate/",
                json=payload,
                headers=_khalti_auth_headers(),
                timeout=15,
            )
            try:
                data = resp.json()
            except ValueError:
                return Response(
                    {'error': 'Invalid response from Khalti', 'detail': resp.text[:500]},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

            if resp.status_code == 401:
                logger.warning(
                    'Khalti initiate HTTP 401 session=%s khalti=%s',
                    session.pk,
                    data,
                )
                return Response(
                    {
                        'error': _khalti_error_message(data),
                        'khalti_response': data,
                        'code': 'khalti_auth_failed',
                        'hint': 'Use sandbox live_secret_key from test-admin.khalti.com with KHALTI_API_URL=https://dev.khalti.com/api/v2',
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if resp.status_code == 200 and data.get('payment_url') and data.get('pidx'):
                clean_notes = re.sub(r'\n?\[khalti_pidx:[^\]]+\]', '', session.notes or '')
                session.notes = clean_notes.strip() + f"\n[khalti_pidx:{data['pidx']}]"
                session.save(update_fields=['notes'])
                return Response({
                    'payment_url': data['payment_url'],
                    'pidx': data['pidx'],
                })
            err_msg = _khalti_error_message(data)
            logger.warning(
                'Khalti initiate failed session=%s http_status=%s error=%s body=%s',
                session.pk,
                resp.status_code,
                err_msg,
                data,
            )
            return Response(
                {
                    'error': err_msg,
                    'khalti_response': data,
                    'code': 'khalti_rejected',
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        except http_requests.RequestException as e:
            logger.exception('Khalti initiate network error session=%s', pk)
            return Response({'error': f'Khalti gateway unreachable: {str(e)}'}, status=status.HTTP_502_BAD_GATEWAY)


class KhaltiVerifyView(APIView):
    """POST /epayment/lookup/ — confirm payment after return_url callback.

    https://docs.khalti.com/khalti-epayment/ — always validate with lookup; do not trust query params alone.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not django_settings.KHALTI_SECRET_KEY:
            return Response(
                {'error': 'Khalti is not configured. Set KHALTI_SECRET_KEY in your .env.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        pidx = request.data.get('pidx')
        session_id = request.data.get('session_id')

        if not pidx:
            return Response({'error': 'pidx is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            resp = http_requests.post(
                f"{django_settings.KHALTI_API_URL}/epayment/lookup/",
                json={'pidx': pidx},
                headers=_khalti_auth_headers(),
                timeout=15,
            )
            try:
                data = resp.json()
            except ValueError:
                return Response(
                    {'error': 'Invalid response from Khalti', 'detail': resp.text[:500]},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
        except http_requests.RequestException as e:
            return Response({'error': f'Khalti lookup failed: {str(e)}'}, status=status.HTTP_502_BAD_GATEWAY)

        if resp.status_code == 401:
            return Response(
                {
                    'error': _khalti_error_message(data),
                    'khalti_response': data,
                    'hint': 'Invalid Khalti secret key on lookup — must match initiate (same KHALTI_SECRET_KEY).',
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if data.get('detail') and not data.get('status'):
            return Response(
                {'error': str(data['detail']), 'khalti_response': data},
                status=status.HTTP_400_BAD_REQUEST,
            )

        pay_status = data.get('status') or data.get('state') or ''
        if str(pay_status).lower() != 'completed':
            return Response(
                {
                    'error': f"Payment not completed. Status: {pay_status or 'Unknown'}",
                    'khalti_status': pay_status,
                    'khalti_response': data,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if session_id:
            session = get_object_or_404(Session, pk=session_id, user=request.user)
        else:
            session = Session.objects.filter(
                user=request.user, notes__contains=f"[khalti_pidx:{pidx}]"
            ).first()
            if not session:
                return Response({'error': 'Session not found for this payment'}, status=status.HTTP_404_NOT_FOUND)

        expected_paisa = int(session.amount * 100)
        total_amt = data.get('total_amount')
        if total_amt is not None and int(total_amt) != expected_paisa:
            return Response(
                {
                    'error': 'Payment amount does not match this session.',
                    'khalti_response': data,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if session.is_paid:
            return Response(SessionSerializer(session).data)

        session.is_paid = True
        session.save(update_fields=['is_paid'])

        Notification.objects.create(
            user=request.user,
            type='session_confirmed',
            title='Payment Successful',
            message=f'Your Khalti payment of Rs. {session.amount} for the session with {session.therapist.name} was successful. Your counselor will start the session soon.',
            link='/sessions',
        )
        if session.therapist.user:
            patient = request.user.get_full_name() or request.user.username
            Notification.objects.create(
                user=session.therapist.user,
                type='session_confirmed',
                title='Payment Received',
                message=f'{patient} has paid Rs. {session.amount} via Khalti for the session on {session.date}. You can now start the session.',
                link='/counselor/sessions',
            )

        return Response({
            'message': 'Payment verified successfully',
            'session': SessionSerializer(session).data,
            'khalti_data': data,
        })


# ─── Reviews / Ratings ──────────────────────────────────────
class ReviewCreateView(generics.CreateAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        session = serializer.validated_data['session']
        if session.user != self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('You can only review your own sessions.')
        if session.status != 'completed':
            from rest_framework.exceptions import ValidationError
            raise ValidationError('You can only review completed sessions.')
        serializer.save(user=self.request.user, therapist=session.therapist)


class TherapistReviewsView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Review.objects.filter(therapist_id=self.kwargs['pk'])


# ─── Notifications ──────────────────────────────────────────
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


class NotificationMarkReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        notif = get_object_or_404(Notification, pk=pk, user=request.user)
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response({'status': 'ok'})


class NotificationMarkAllReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'ok'})


class NotificationUnreadCountView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        count = Notification.objects.filter(user=request.user, is_read=False).count()
        return Response({'unread_count': count})


# ─── Counselor Views ────────────────────────────────────────

class IsCounselor(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'counselor'


class CounselorProfileSetupView(APIView):
    """Counselor creates/updates Therapist profile AND syncs User account fields."""
    permission_classes = [IsCounselor]

    def get(self, request):
        user = request.user
        try:
            profile = user.therapist_profile
            data = TherapistProfileSerializer(profile).data
        except Therapist.DoesNotExist:
            data = {'has_profile': False}

        data['username'] = user.username
        data['first_name'] = user.first_name
        data['last_name'] = user.last_name
        data['account_email'] = user.email
        return Response(data)

    def post(self, request):
        user = request.user
        user_fields_changed = False

        new_username = request.data.get('username')
        if new_username and new_username != user.username:
            from django.contrib.auth import get_user_model
            User = get_user_model()
            if User.objects.exclude(pk=user.pk).filter(username=new_username).exists():
                return Response({'username': ['This username is already taken.']}, status=status.HTTP_400_BAD_REQUEST)
            user.username = new_username
            user_fields_changed = True

        new_first = request.data.get('first_name')
        new_last = request.data.get('last_name')
        new_email = request.data.get('account_email')

        if new_first is not None and new_first != user.first_name:
            user.first_name = new_first
            user_fields_changed = True
        if new_last is not None and new_last != user.last_name:
            user.last_name = new_last
            user_fields_changed = True
        if new_email and new_email != user.email:
            user.email = new_email
            user_fields_changed = True

        if user_fields_changed:
            user.save()

        try:
            profile = user.therapist_profile
            serializer = TherapistProfileSerializer(profile, data=request.data, partial=True)
        except Therapist.DoesNotExist:
            serializer = TherapistProfileSerializer(data=request.data)

        if serializer.is_valid():
            therapist = serializer.save(user=user)
            resp_data = TherapistProfileSerializer(therapist).data
            resp_data['username'] = user.username
            resp_data['first_name'] = user.first_name
            resp_data['last_name'] = user.last_name
            resp_data['account_email'] = user.email
            return Response(resp_data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CounselorDashboardView(APIView):
    permission_classes = [IsCounselor]

    def get(self, request):
        user = request.user
        try:
            therapist = user.therapist_profile
        except Therapist.DoesNotExist:
            return Response({
                'has_profile': False,
                'message': 'Please set up your counselor profile first.',
            })

        all_sessions = Session.objects.filter(therapist=therapist)
        pending = all_sessions.filter(status='pending')
        confirmed = all_sessions.filter(status='confirmed')
        completed = all_sessions.filter(status='completed')
        reviews = Review.objects.filter(therapist=therapist)
        unread = Notification.objects.filter(user=user, is_read=False).count()

        recent_sessions = all_sessions.order_by('-created_at')[:10]
        recent_reviews = reviews.order_by('-created_at')[:5]

        return Response({
            'has_profile': True,
            'profile': TherapistProfileSerializer(therapist).data,
            'stats': {
                'total_sessions': all_sessions.count(),
                'pending_count': pending.count(),
                'confirmed_count': confirmed.count(),
                'completed_count': completed.count(),
                'total_reviews': reviews.count(),
                'average_rating': therapist.average_rating,
                'unread_notifs': unread,
            },
            'recent_sessions': CounselorSessionSerializer(recent_sessions, many=True).data,
            'recent_reviews': ReviewSerializer(recent_reviews, many=True).data,
        })


class CounselorSessionsListView(APIView):
    permission_classes = [IsCounselor]

    def get(self, request):
        try:
            therapist = request.user.therapist_profile
        except Therapist.DoesNotExist:
            return Response([], status=status.HTTP_200_OK)

        status_filter = request.query_params.get('status')
        qs = Session.objects.filter(therapist=therapist)
        if status_filter:
            qs = qs.filter(status=status_filter)
        return Response(CounselorSessionSerializer(qs, many=True).data)


class CounselorSessionConfirmView(APIView):
    permission_classes = [IsCounselor]

    def post(self, request, pk):
        try:
            therapist = request.user.therapist_profile
        except Therapist.DoesNotExist:
            return Response({'error': 'No counselor profile'}, status=status.HTTP_400_BAD_REQUEST)

        session = get_object_or_404(Session, pk=pk, therapist=therapist)
        if session.status != 'pending':
            return Response({'error': 'Only pending sessions can be confirmed'}, status=status.HTTP_400_BAD_REQUEST)

        session.status = 'confirmed'
        session.save(update_fields=['status'])

        Notification.objects.create(
            user=session.user,
            type='session_confirmed',
            title='Session Confirmed — Payment Required',
            message=f'{therapist.name} has confirmed your session on {session.date}. Please complete payment to finalize.',
            link='/sessions',
        )
        return Response(CounselorSessionSerializer(session).data)


class CounselorSessionMeetLinkView(APIView):
    """Save a Google Meet URL after payment (confirmed + paid) or update during session."""
    permission_classes = [IsCounselor]

    def post(self, request, pk):
        try:
            therapist = request.user.therapist_profile
        except Therapist.DoesNotExist:
            return Response({'error': 'No counselor profile'}, status=status.HTTP_400_BAD_REQUEST)

        session = get_object_or_404(Session, pk=pk, therapist=therapist)
        if session.status not in ('confirmed', 'in_progress'):
            return Response({'error': 'Meet link can only be set for confirmed or in-progress sessions'}, status=status.HTTP_400_BAD_REQUEST)
        if session.status == 'confirmed' and not session.is_paid:
            return Response({'error': 'Meet link is available after the patient has paid'}, status=status.HTTP_400_BAD_REQUEST)

        link = _normalize_meet_link(request.data.get('meet_link'))
        if link is None:
            return Response({'error': 'Use a valid https://meet.google.com/… link'}, status=status.HTTP_400_BAD_REQUEST)

        prev = session.meet_link
        session.meet_link = link
        session.save(update_fields=['meet_link'])

        if link and link != prev:
            Notification.objects.create(
                user=session.user,
                type='session_confirmed',
                title='Video call link',
                message=f'{therapist.name} shared a Google Meet link for your session.',
                link='/sessions',
            )
        return Response(CounselorSessionSerializer(session).data)


class CounselorSessionStartView(APIView):
    """Counselor starts a session (confirmed + paid -> in_progress). Opens messaging."""
    permission_classes = [IsCounselor]

    def post(self, request, pk):
        try:
            therapist = request.user.therapist_profile
        except Therapist.DoesNotExist:
            return Response({'error': 'No counselor profile'}, status=status.HTTP_400_BAD_REQUEST)

        session = get_object_or_404(Session, pk=pk, therapist=therapist)
        if session.status != 'confirmed':
            return Response({'error': 'Only confirmed sessions can be started'}, status=status.HTTP_400_BAD_REQUEST)
        if not session.is_paid:
            return Response({'error': 'Cannot start — patient has not paid yet'}, status=status.HTTP_400_BAD_REQUEST)

        link = _normalize_meet_link(request.data.get('meet_link'))
        if request.data.get('meet_link') and link is None:
            return Response({'error': 'Use a valid https://meet.google.com/… link'}, status=status.HTTP_400_BAD_REQUEST)
        update_fields = ['status']
        if link is not None and link:
            session.meet_link = link
            update_fields.append('meet_link')

        session.status = 'in_progress'
        session.save(update_fields=list(dict.fromkeys(update_fields)))

        _get_or_create_conversation(session)

        Notification.objects.create(
            user=session.user,
            type='session_confirmed',
            title='Session Started',
            message=f'{therapist.name} has started your session. You can now message your counselor.',
            link='/messages',
        )
        return Response(CounselorSessionSerializer(session).data)


class CounselorSessionCompleteView(APIView):
    """Counselor marks an in-progress session as complete."""
    permission_classes = [IsCounselor]

    def post(self, request, pk):
        try:
            therapist = request.user.therapist_profile
        except Therapist.DoesNotExist:
            return Response({'error': 'No counselor profile'}, status=status.HTTP_400_BAD_REQUEST)

        session = get_object_or_404(Session, pk=pk, therapist=therapist)
        if session.status != 'in_progress':
            return Response({'error': 'Only in-progress sessions can be completed'}, status=status.HTTP_400_BAD_REQUEST)

        session.status = 'completed'
        session.save(update_fields=['status'])

        Notification.objects.create(
            user=session.user,
            type='session_confirmed',
            title='Session Completed',
            message=f'Your session with {therapist.name} is complete. You can now leave a review.',
            link='/sessions',
        )
        return Response(CounselorSessionSerializer(session).data)


class CounselorVentsView(generics.ListAPIView):
    """Counselor can see all vents (for reviewing / responding)"""
    serializer_class = VentPostSerializer
    permission_classes = [IsCounselor]
    queryset = VentPost.objects.all()


# ─── Messaging ──────────────────────────────────────────────

class ConversationListView(APIView):
    """List all conversations for the logged-in user (both users and counselors)."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        convos = Conversation.objects.filter(participants=request.user)
        serializer = ConversationSerializer(convos, many=True, context={'request': request})
        return Response(serializer.data)


class ConversationMessagesView(APIView):
    """Get messages for a conversation, or send a new message."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        convo = get_object_or_404(Conversation, pk=pk, participants=request.user)
        convo.messages.filter(is_read=False).exclude(sender=request.user).update(is_read=True)
        messages = convo.messages.all()
        serializer = MessageSerializer(messages, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request, pk):
        convo = get_object_or_404(Conversation, pk=pk, participants=request.user)
        content = request.data.get('content', '').strip()
        if not content:
            return Response({'error': 'Message content is required'}, status=status.HTTP_400_BAD_REQUEST)

        msg = Message.objects.create(
            conversation=convo,
            sender=request.user,
            content=content,
        )
        convo.save()

        other_user = convo.participants.exclude(id=request.user.id).first()
        if other_user:
            sender_name = request.user.get_full_name() or request.user.username
            Notification.objects.create(
                user=other_user,
                type='system',
                title=f'New message from {sender_name}',
                message=content[:100],
                link='/messages',
            )

        return Response(
            MessageSerializer(msg, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class ConversationMarkReadView(APIView):
    """Mark all messages in a conversation as read for the current user."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        convo = get_object_or_404(Conversation, pk=pk, participants=request.user)
        updated = convo.messages.filter(is_read=False).exclude(sender=request.user).update(is_read=True)
        return Response({'status': 'ok', 'marked': updated})


class UnreadMessagesCountView(APIView):
    """Total unread message count across all conversations."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        count = Message.objects.filter(
            conversation__participants=request.user,
            is_read=False,
        ).exclude(sender=request.user).count()
        return Response({'unread_count': count})


# ─── Calls ──────────────────────────────────────────────────

class CallInitiateView(APIView):
    """Start a call in a conversation. Creates a ringing CallRecord."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        convo_id = request.data.get('conversation_id')
        call_type = request.data.get('call_type', 'audio')
        caller_peer_id = request.data.get('peer_id', '')

        if call_type not in ('audio', 'video'):
            return Response({'error': 'Invalid call type'}, status=status.HTTP_400_BAD_REQUEST)

        convo = get_object_or_404(Conversation, pk=convo_id, participants=request.user)
        callee = convo.participants.exclude(id=request.user.id).first()
        if not callee:
            return Response({'error': 'No other participant'}, status=status.HTTP_400_BAD_REQUEST)

        active = CallRecord.objects.filter(
            conversation=convo, status__in=('ringing', 'active'),
        ).exists()
        if active:
            return Response({'error': 'A call is already in progress'}, status=status.HTTP_409_CONFLICT)

        session_obj = convo.session if hasattr(convo, 'session') else None
        call = CallRecord.objects.create(
            conversation=convo,
            session=session_obj,
            caller=request.user,
            callee=callee,
            call_type=call_type,
            caller_peer_id=caller_peer_id,
        )

        caller_name = request.user.get_full_name() or request.user.username
        Notification.objects.create(
            user=callee,
            type='system',
            title=f'Incoming {call.get_call_type_display()}',
            message=f'{caller_name} is calling you.',
            link='/messages',
        )

        return Response(
            CallRecordSerializer(call, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class CallStatusView(APIView):
    """Check/update call status (polling endpoint)."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        call = get_object_or_404(CallRecord, pk=pk)
        if request.user not in (call.caller, call.callee):
            return Response({'error': 'Not part of this call'}, status=status.HTTP_403_FORBIDDEN)
        return Response(CallRecordSerializer(call, context={'request': request}).data)


class CallAnswerView(APIView):
    """Callee answers a ringing call."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        call = get_object_or_404(CallRecord, pk=pk, callee=request.user)
        if call.status != 'ringing':
            return Response({'error': 'Call is not ringing'}, status=status.HTTP_400_BAD_REQUEST)

        call.status = 'active'
        call.callee_peer_id = request.data.get('peer_id', '')
        call.started_at = timezone.now()
        call.save(update_fields=['status', 'callee_peer_id', 'started_at'])
        return Response(CallRecordSerializer(call, context={'request': request}).data)


class CallDeclineView(APIView):
    """Callee declines a ringing call."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        call = get_object_or_404(CallRecord, pk=pk, callee=request.user)
        if call.status != 'ringing':
            return Response({'error': 'Call is not ringing'}, status=status.HTTP_400_BAD_REQUEST)
        call.status = 'declined'
        call.save(update_fields=['status'])
        _create_call_chat_message(call)
        return Response(CallRecordSerializer(call, context={'request': request}).data)


class CallEndView(APIView):
    """End an active or ringing call."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        call = get_object_or_404(CallRecord, pk=pk)
        if request.user not in (call.caller, call.callee):
            return Response({'error': 'Not part of this call'}, status=status.HTTP_403_FORBIDDEN)
        if call.status not in ('ringing', 'active'):
            return Response({'error': 'Call already ended'}, status=status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        if call.status == 'ringing':
            call.status = 'missed'
        else:
            call.status = 'completed'
            if call.started_at:
                call.duration_seconds = int((now - call.started_at).total_seconds())
        call.ended_at = now
        call.save(update_fields=['status', 'ended_at', 'duration_seconds'])
        _create_call_chat_message(call)
        return Response(CallRecordSerializer(call, context={'request': request}).data)


class IncomingCallView(APIView):
    """Check if there's a ringing call for the current user in a conversation."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        convo_id = request.query_params.get('conversation_id')
        qs = CallRecord.objects.filter(callee=request.user, status='ringing')
        if convo_id:
            qs = qs.filter(conversation_id=convo_id)
        call = qs.first()
        if call:
            return Response(CallRecordSerializer(call, context={'request': request}).data)
        return Response(None, status=status.HTTP_204_NO_CONTENT)


class ConversationCallsView(APIView):
    """Get call history for a conversation."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        convo = get_object_or_404(Conversation, pk=pk, participants=request.user)
        calls = convo.calls.all()
        return Response(CallRecordSerializer(calls, many=True, context={'request': request}).data)


# ─── Session Record ─────────────────────────────────────────

class SessionRecordView(APIView):
    """Full session record: details, messages, calls, review."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        session = get_object_or_404(Session, pk=pk)
        if request.user != session.user:
            is_counselor = (
                hasattr(request.user, 'therapist_profile')
                and session.therapist == request.user.therapist_profile
            )
            if not is_counselor:
                return Response({'error': 'Access denied'}, status=status.HTTP_403_FORBIDDEN)
        return Response(SessionRecordSerializer(session, context={'request': request}).data)


# ─── Health Check ───────────────────────────────────────────
class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'status': 'healthy',
            'service': 'SafeSpace Mental Health API',
            'version': '1.0.0',
        })
