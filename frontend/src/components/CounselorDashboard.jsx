import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Heart, ArrowLeft, Stethoscope, CalendarDays, CheckCircle,
  Clock, Star, Users, Bell, AlertCircle, Loader2, UserCog
} from 'lucide-react';
import './CounselorDashboard.css';

const POLL_INTERVAL = 8000;

export default function CounselorDashboard() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/counselor/dashboard/`);
      if (res.ok) setData(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  }, [authFetch, API_BASE]);

  useEffect(() => {
    if (!user || user.role !== 'counselor') { navigate('/dashboard'); return; }
    fetchDashboard();
    const interval = setInterval(fetchDashboard, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [user, fetchDashboard]);

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  if (loading) {
    return (
      <div className="cdash-page">
        <div className="cdash-loading"><Loader2 className="cdash-spinner-icon" /><p>Loading dashboard...</p></div>
      </div>
    );
  }

  if (data && !data.has_profile) {
    return (
      <div className="cdash-page">
        <header className="cdash-header">
          <div className="cdash-container">
            <div className="cdash-header__inner">
              <button type="button" className="cdash-header__back" onClick={() => navigate('/')} aria-label="Back to home">
                <ArrowLeft size={18} />
              </button>
              <Link to="/" className="cdash-header__logo">
                <div className="cdash-header__logo-icon"><Heart fill="white" size={16} /></div>
                <span className="cdash-header__logo-text">SafeSpace</span>
              </Link>
            </div>
          </div>
        </header>
        <main className="cdash-main">
          <div className="cdash-container">
            <div className="cdash-setup-prompt">
              <UserCog size={56} />
              <h2>Set Up Your Counselor Profile</h2>
              <p>Before you can receive sessions and help users, you need to create your professional profile.</p>
              <Link to="/counselor/profile" className="cdash-btn cdash-btn--primary">
                <UserCog size={18} /> Set Up Profile
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const stats = data?.stats || {};
  const profile = data?.profile || {};

  return (
    <div className="cdash-page">
      <header className="cdash-header">
        <div className="cdash-container">
          <div className="cdash-header__inner">
            <button type="button" className="cdash-header__back" onClick={() => navigate('/')} aria-label="Back to home">
              <ArrowLeft size={18} />
            </button>
            <Link to="/" className="cdash-header__logo">
              <div className="cdash-header__logo-icon"><Heart fill="white" size={16} /></div>
              <span className="cdash-header__logo-text">SafeSpace</span>
            </Link>
            <div className="cdash-header__spacer" />
            <div className="cdash-header__badge"><Stethoscope size={14} strokeWidth={2} /> Counselor</div>
          </div>
        </div>
      </header>

      <main className="cdash-main">
        <div className="cdash-container">
          <div className="cdash-intro">
            <div className="cdash-welcome">
              <div className="cdash-welcome__avatar">
                {user?.avatar ? <img src={user.avatar} alt="" /> : <span>{initial}</span>}
              </div>
              <div className="cdash-welcome__text">
                <h1>Welcome, {profile.name || user?.name || 'Counselor'}</h1>
                <p className="cdash-welcome__sub">
                  {[profile.specialization_display, profile.location].filter(Boolean).join(' · ') || 'Counselor dashboard'}
                </p>
              </div>
              <div className="cdash-welcome__rating" title="Average rating">
                <Star size={16} fill="#f59e0b" stroke="#f59e0b" />
                <span className="cdash-welcome__rating-val">{profile.average_rating || '0.0'}</span>
                <span className="cdash-welcome__rating-cnt">{profile.review_count || 0} reviews</span>
              </div>
            </div>
            <div className="cdash-live" aria-live="polite">
              <span className="cdash-live__dot" />
              <span>Live · refreshes every {POLL_INTERVAL / 1000}s</span>
            </div>
          </div>

          {/* Stats */}
          <div className="cdash-stats">
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--amber"><AlertCircle /></div>
              <div><p className="cdash-stat__val">{stats.pending_count ?? 0}</p><p className="cdash-stat__label">Pending</p></div>
            </div>
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--green"><CheckCircle /></div>
              <div><p className="cdash-stat__val">{stats.confirmed_count ?? 0}</p><p className="cdash-stat__label">Confirmed</p></div>
            </div>
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--blue"><CalendarDays /></div>
              <div><p className="cdash-stat__val">{stats.completed_count ?? 0}</p><p className="cdash-stat__label">Completed</p></div>
            </div>
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--purple"><Star /></div>
              <div><p className="cdash-stat__val">{stats.average_rating || '—'}</p><p className="cdash-stat__label">Avg Rating</p></div>
            </div>
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--teal"><Users /></div>
              <div><p className="cdash-stat__val">{stats.total_sessions ?? 0}</p><p className="cdash-stat__label">Total Sessions</p></div>
            </div>
            <div className="cdash-stat">
              <div className="cdash-stat__icon cdash-stat__icon--red"><Bell /></div>
              <div><p className="cdash-stat__val">{stats.unread_notifs ?? 0}</p><p className="cdash-stat__label">Unread</p></div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="cdash-actions">
            <Link to="/counselor/sessions" className="cdash-action">
              <CalendarDays /> Manage Sessions
              {stats.pending_count > 0 && <span className="cdash-action__badge">{stats.pending_count} new</span>}
            </Link>
            <Link to="/counselor/profile" className="cdash-action">
              <UserCog /> Edit Profile
            </Link>
            <Link to="/notifications" className="cdash-action">
              <Bell /> Notifications
              {stats.unread_notifs > 0 && <span className="cdash-action__badge">{stats.unread_notifs}</span>}
            </Link>
            <Link to="/ventwall" className="cdash-action">
              <Users /> Review Vents
            </Link>
          </div>

          {/* Recent Sessions */}
          {data?.recent_sessions?.length > 0 && (
            <div className="cdash-section">
              <h2><CalendarDays size={20} /> Recent Sessions</h2>
              <div className="cdash-session-list">
                {data.recent_sessions.slice(0, 6).map(s => (
                  <div key={s.id} className="cdash-session-card">
                    <div className="cdash-session-card__avatar">{s.patient_initial}</div>
                    <div className="cdash-session-card__info">
                      <span className="cdash-session-card__name">{s.patient_name}</span>
                      <span className="cdash-session-card__date">{s.date} at {s.time}</span>
                    </div>
                    <span className={`cdash-session-card__status cdash-session-card__status--${s.status}`}>
                      {s.status_display}
                    </span>
                  </div>
                ))}
              </div>
              <Link to="/counselor/sessions" className="cdash-section__link">View all sessions &rarr;</Link>
            </div>
          )}

          {/* Recent Reviews */}
          {data?.recent_reviews?.length > 0 && (
            <div className="cdash-section">
              <h2><Star size={20} /> Recent Reviews</h2>
              <div className="cdash-review-list">
                {data.recent_reviews.map(r => (
                  <div key={r.id} className="cdash-review-card">
                    <div className="cdash-review-card__stars">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={14} fill={i < r.rating ? '#f59e0b' : 'none'} stroke="#f59e0b" />
                      ))}
                    </div>
                    <p className="cdash-review-card__comment">{r.comment || 'No comment'}</p>
                    <span className="cdash-review-card__meta">{r.user_name} &middot; {r.time_ago}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
