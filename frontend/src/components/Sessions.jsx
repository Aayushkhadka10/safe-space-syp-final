import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import {
  CalendarDays, ChevronLeft, Clock, MapPin, Star, Search,
  CreditCard, XCircle, MessageSquare, Filter, CheckCircle, AlertCircle,
  Play, MessageCircle, Video,
} from 'lucide-react';
import './Sessions.css';

const SPECIALIZATIONS = [
  { value: '', label: 'All Specializations' },
  { value: 'anxiety', label: 'Anxiety' },
  { value: 'depression', label: 'Depression' },
  { value: 'trauma', label: 'Trauma' },
  { value: 'relationship', label: 'Relationship' },
  { value: 'addiction', label: 'Addiction' },
  { value: 'child', label: 'Child Psychology' },
  { value: 'general', label: 'General Counseling' },
];

export default function Sessions() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('browse');
  const [therapists, setTherapists] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [specFilter, setSpecFilter] = useState('');
  const [searchQ, setSearchQ] = useState('');

  // Booking state
  const [bookingTherapist, setBookingTherapist] = useState(null);
  const [bookDate, setBookDate] = useState('');
  const [bookTime, setBookTime] = useState('');
  const [bookNotes, setBookNotes] = useState('');
  const [booking, setBooking] = useState(false);

  // Review state
  const [reviewSession, setReviewSession] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [toast, setToast] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [tRes, sRes] = await Promise.all([
        fetch(`${API_BASE}/therapists/?available=true`),
        authFetch(`${API_BASE}/sessions/`),
      ]);
      if (tRes.ok) setTherapists(await tRes.json());
      if (sRes.ok) setSessions(await sRes.json());
    } catch { /* offline */ }
    setLoading(false);
  }, [authFetch, API_BASE]);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [user, fetchData]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const filteredTherapists = therapists.filter(t => {
    const matchSpec = !specFilter || t.specialization === specFilter;
    const matchSearch = !searchQ || t.name.toLowerCase().includes(searchQ.toLowerCase());
    return matchSpec && matchSearch;
  });

  const handleBook = async () => {
    if (!bookDate || !bookTime) {
      setToast({ type: 'error', msg: 'Please select date and time' });
      return;
    }
    setBooking(true);
    try {
      const res = await authFetch(`${API_BASE}/sessions/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          therapist: bookingTherapist.id,
          date: bookDate,
          time: bookTime,
          notes: bookNotes,
        }),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Session booked successfully!' });
        setBookingTherapist(null);
        setBookDate('');
        setBookTime('');
        setBookNotes('');
        fetchData();
        setTab('my-sessions');
      } else {
        const err = await res.json();
        setToast({ type: 'error', msg: err.detail || 'Failed to book' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setBooking(false);
  };

  const handleCancel = async (id) => {
    try {
      const res = await authFetch(`${API_BASE}/sessions/${id}/cancel/`, { method: 'POST' });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Session cancelled' });
        fetchData();
      }
    } catch {
      setToast({ type: 'error', msg: 'Failed to cancel' });
    }
  };

  const handlePay = async (id) => {
    try {
      setToast({ type: 'info', msg: 'Redirecting to Khalti payment...' });
      const res = await authFetch(`${API_BASE}/sessions/${id}/pay/initiate/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setToast({
          type: 'error',
          msg: data.detail || 'Not logged in or session expired. Please log in again.',
        });
        return;
      }
      if (res.ok && data.payment_url) {
        localStorage.setItem('khalti_session_id', String(id));
        window.location.href = data.payment_url;
        return;
      }
      const payMsg =
        data.code === 'session_not_confirmed'
          ? 'Your counselor must confirm this session before you can pay.'
          : data.error || data.detail || 'Could not start payment';
      setToast({ type: 'error', msg: payMsg });
    } catch {
      setToast({ type: 'error', msg: 'Payment initiation failed' });
    }
  };

  const handleReview = async () => {
    if (!reviewSession) return;
    setSubmittingReview(true);
    try {
      const res = await authFetch(`${API_BASE}/reviews/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session: reviewSession.id,
          therapist: reviewSession.therapist,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Review submitted!' });
        setReviewSession(null);
        setReviewRating(5);
        setReviewComment('');
        fetchData();
      } else {
        const err = await res.json();
        setToast({ type: 'error', msg: err.detail || err[0] || 'Failed to submit review' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setSubmittingReview(false);
  };

  const getMinDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  };

  const statusColors = {
    pending: '#f59e0b',
    confirmed: '#10b981',
    in_progress: '#8b5cf6',
    completed: '#3b82f6',
    cancelled: '#ef4444',
  };

  if (loading) {
    return (
      <div className="sessions-page">
        <div className="sessions-loading"><div className="sessions-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="sessions-page">
      {toast && (
        <div className={`sessions-toast sessions-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <header className="sessions-header">
        <button className="sessions-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="sessions-header__title-row">
          <CalendarDays size={28} />
          <h1>Counseling Sessions</h1>
        </div>
        <p className="sessions-header__sub">Book and manage your sessions with counselors</p>
      </header>

      <div className="sessions-content">
        <div className="sessions-tabs">
          <button className={`sessions-tab ${tab === 'browse' ? 'sessions-tab--active' : ''}`} onClick={() => setTab('browse')}>
            <Search size={16} /> Find Counselors
          </button>
          <button className={`sessions-tab ${tab === 'my-sessions' ? 'sessions-tab--active' : ''}`} onClick={() => setTab('my-sessions')}>
            <CalendarDays size={16} /> My Sessions {sessions.length > 0 && `(${sessions.length})`}
          </button>
        </div>

        {/* Browse Therapists */}
        {tab === 'browse' && !bookingTherapist && (
          <div className="sessions-browse">
            <div className="sessions-filters">
              <div className="sessions-search">
                <Search size={18} />
                <input placeholder="Search counselors..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
              </div>
              <select className="sessions-spec-select" value={specFilter} onChange={e => setSpecFilter(e.target.value)}>
                {SPECIALIZATIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            {filteredTherapists.length === 0 ? (
              <div className="sessions-empty">
                <Search size={48} />
                <h3>No counselors found</h3>
                <p>Try adjusting your filters</p>
              </div>
            ) : (
              <div className="sessions-therapist-grid">
                {filteredTherapists.map(t => (
                  <div key={t.id} className="therapist-card">
                    <div className="therapist-card__avatar">
                      {t.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="therapist-card__info">
                      <h3>{t.name}</h3>
                      <span className="therapist-card__spec">{t.specialization_display}</span>
                      <p className="therapist-card__bio">
                        {t.bio.length > 100 ? t.bio.slice(0, 100) + '...' : t.bio}
                      </p>
                      <div className="therapist-card__meta">
                        <span><Clock size={14} /> {t.experience_years} yrs exp</span>
                        <span><MapPin size={14} /> {t.location}</span>
                        <span><Star size={14} fill="#f59e0b" stroke="#f59e0b" /> {t.average_rating || 'New'}</span>
                      </div>
                      <div className="therapist-card__bottom">
                        <span className="therapist-card__fee">Rs. {t.consultation_fee}/session</span>
                        <button className="sessions-btn sessions-btn--primary" onClick={() => setBookingTherapist(t)}>
                          Book Session
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Booking Form */}
        {tab === 'browse' && bookingTherapist && (
          <div className="sessions-booking">
            <button className="sessions-back-link" onClick={() => setBookingTherapist(null)}>
              <ChevronLeft size={18} /> Back to counselors
            </button>
            <div className="sessions-booking__card">
              <h2>Book Session with {bookingTherapist.name}</h2>
              <p className="sessions-booking__spec">{bookingTherapist.specialization_display} | Rs. {bookingTherapist.consultation_fee}/session</p>

              <div className="sessions-booking__field">
                <label>Date</label>
                <input type="date" min={getMinDate()} value={bookDate} onChange={e => setBookDate(e.target.value)} />
              </div>
              <div className="sessions-booking__field">
                <label>Time</label>
                <input type="time" value={bookTime} onChange={e => setBookTime(e.target.value)} />
              </div>
              <div className="sessions-booking__field">
                <label>Notes (optional)</label>
                <textarea placeholder="Anything you'd like the counselor to know..." value={bookNotes} onChange={e => setBookNotes(e.target.value)} rows={3} />
              </div>
              <button className="sessions-btn sessions-btn--primary sessions-btn--full" onClick={handleBook} disabled={booking}>
                <CalendarDays size={18} /> {booking ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}

        {/* My Sessions */}
        {tab === 'my-sessions' && (
          <div className="sessions-list">
            {sessions.length === 0 ? (
              <div className="sessions-empty">
                <CalendarDays size={48} />
                <h3>No sessions booked</h3>
                <p>Browse counselors and book your first session</p>
                <button className="sessions-btn sessions-btn--primary" onClick={() => setTab('browse')}>
                  Find Counselors
                </button>
              </div>
            ) : (
              <div className="sessions-cards">
                {sessions.map(s => (
                  <div key={s.id} className="session-card">
                    <div className="session-card__status" style={{ background: statusColors[s.status] + '15', color: statusColors[s.status] }}>
                      {s.status === 'pending' && <AlertCircle size={14} />}
                      {s.status === 'confirmed' && <CheckCircle size={14} />}
                      {s.status === 'in_progress' && <Play size={14} />}
                      {s.status === 'completed' && <CheckCircle size={14} />}
                      {s.status === 'cancelled' && <XCircle size={14} />}
                      {s.status_display}
                    </div>
                    <h3 className="session-card__therapist">{s.therapist_name}</h3>
                    <span className="session-card__spec">{s.therapist_specialization}</span>
                    <div className="session-card__details">
                      <span><CalendarDays size={14} /> {s.date}</span>
                      <span><Clock size={14} /> {s.time}</span>
                      <span><CreditCard size={14} /> Rs. {s.amount} {s.is_paid ? '(Paid)' : '(Unpaid)'}</span>
                    </div>
                    {s.status === 'pending' && (
                      <div className="session-card__info-alert">
                        <Clock size={14} />
                        <span>Waiting for counselor to confirm your session.</span>
                      </div>
                    )}
                    {s.status === 'confirmed' && !s.is_paid && (
                      <div className="session-card__pay-alert">
                        <AlertCircle size={14} />
                        <span>Counselor approved — please complete payment to finalize your session.</span>
                      </div>
                    )}
                    {s.status === 'confirmed' && s.is_paid && (
                      <div className="session-card__info-alert">
                        <Clock size={14} />
                        <span>
                          Payment complete.
                          {s.meet_link
                            ? ' Join the video call when you are ready, or wait for your counselor to start the session.'
                            : ' Waiting for your counselor to share the video link or start the session.'}
                        </span>
                      </div>
                    )}
                    {s.status === 'in_progress' && (
                      <div className="session-card__info-alert" style={{ background: '#f5f3ff', borderColor: '#ddd6fe', color: '#6d28d9' }}>
                        <Play size={14} />
                        <span>Session is in progress. You can message your counselor{s.meet_link ? ' or join the video call below.' : '.'}</span>
                      </div>
                    )}
                    {s.notes && (() => {
                      const clean = s.notes.replace(/\n?\[khalti_pidx:[^\]]+\]/g, '').trim();
                      return clean ? <p className="session-card__notes">{clean}</p> : null;
                    })()}
                    <div className="session-card__actions">
                      {s.meet_link && ((s.status === 'confirmed' && s.is_paid) || s.status === 'in_progress') && (
                        <a
                          href={s.meet_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sessions-btn sessions-btn--meet"
                        >
                          <Video size={16} /> Join Google Meet
                        </a>
                      )}
                      {s.status === 'confirmed' && !s.is_paid && (
                        <button className="sessions-btn sessions-btn--pay" onClick={() => handlePay(s.id)}>
                          <CreditCard size={16} /> Pay with Khalti
                        </button>
                      )}
                      {(s.status === 'pending' || (s.status === 'confirmed' && !s.is_paid)) && (
                        <button className="sessions-btn sessions-btn--cancel" onClick={() => handleCancel(s.id)}>
                          <XCircle size={16} /> Cancel
                        </button>
                      )}
                      {(s.status === 'in_progress' || s.status === 'completed') && (
                        <Link to="/messages" className="sessions-btn sessions-btn--primary" style={{ textDecoration: 'none' }}>
                          <MessageCircle size={16} /> Message Counselor
                        </Link>
                      )}
                      {(s.status === 'in_progress' || s.status === 'completed') && (
                        <Link to={`/sessions/${s.id}/record`} className="sessions-btn sessions-btn--outline" style={{ textDecoration: 'none' }}>
                          <CalendarDays size={16} /> View Record
                        </Link>
                      )}
                      {s.status === 'completed' && !s.has_review && (
                        <button className="sessions-btn sessions-btn--review" onClick={() => { setReviewSession(s); setReviewRating(5); setReviewComment(''); }}>
                          <Star size={16} /> Leave Review
                        </button>
                      )}
                      {s.has_review && (
                        <span className="session-card__reviewed"><CheckCircle size={14} /> Reviewed</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Review Modal */}
      {reviewSession && (
        <div className="sessions-modal-overlay" onClick={() => setReviewSession(null)}>
          <div className="sessions-modal" onClick={e => e.stopPropagation()}>
            <h2>Review Session</h2>
            <p>With {reviewSession.therapist_name}</p>
            <div className="sessions-modal__stars">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  className={`sessions-star ${reviewRating >= n ? 'sessions-star--active' : ''}`}
                  onClick={() => setReviewRating(n)}
                >
                  <Star size={28} fill={reviewRating >= n ? '#f59e0b' : 'none'} stroke="#f59e0b" />
                </button>
              ))}
            </div>
            <textarea
              placeholder="Share your experience..."
              value={reviewComment}
              onChange={e => setReviewComment(e.target.value)}
              rows={4}
              className="sessions-modal__textarea"
            />
            <div className="sessions-modal__actions">
              <button className="sessions-btn sessions-btn--outline" onClick={() => setReviewSession(null)}>Cancel</button>
              <button className="sessions-btn sessions-btn--primary" onClick={handleReview} disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
