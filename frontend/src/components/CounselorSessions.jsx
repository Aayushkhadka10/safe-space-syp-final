import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import {
  CalendarDays, ChevronLeft, CheckCircle, Clock, XCircle, AlertCircle,
  Mail, CreditCard, Play, MessageCircle, FileText, Video, ExternalLink, Copy,
} from 'lucide-react';
import './CounselorSessions.css';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const POLL_INTERVAL = 6000;
const MEET_NEW = 'https://meet.google.com/new';

export default function CounselorSessions() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [allSessions, setAllSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [toast, setToast] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [meetDraft, setMeetDraft] = useState({});

  const fetchSessions = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/counselor/sessions/`);
      if (res.ok) setAllSessions(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  }, [authFetch, API_BASE]);

  const sessions = useMemo(() => {
    if (!statusFilter) return allSessions;
    return allSessions.filter((s) => s.status === statusFilter);
  }, [allSessions, statusFilter]);

  const counts = useMemo(
    () => ({
      pending: allSessions.filter((s) => s.status === 'pending').length,
      in_progress: allSessions.filter((s) => s.status === 'in_progress').length,
    }),
    [allSessions],
  );

  useEffect(() => {
    if (!user || user.role !== 'counselor') {
      navigate('/dashboard');
      return;
    }
    fetchSessions();
    const interval = setInterval(fetchSessions, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [user, fetchSessions, navigate]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const meetValue = (s) => (meetDraft[s.id] !== undefined ? meetDraft[s.id] : (s.meet_link || ''));

  const handleSaveMeetLink = async (id) => {
    const s = allSessions.find((x) => x.id === id);
    const trimmed = (meetDraft[id] !== undefined ? meetDraft[id] : (s?.meet_link || '')).trim();
    setActionLoading(`meet-${id}`);
    try {
      const res = await authFetch(`${API_BASE}/counselor/sessions/${id}/meet-link/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meet_link: trimmed }),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: trimmed ? 'Meet link saved. Patient was notified.' : 'Meet link cleared.' });
        fetchSessions();
      } else {
        const err = await res.json().catch(() => ({}));
        setToast({ type: 'error', msg: err.error || 'Could not save link' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setActionLoading(null);
  };

  const handleConfirm = async (id) => {
    setActionLoading(id);
    try {
      const res = await authFetch(`${API_BASE}/counselor/sessions/${id}/confirm/`, { method: 'POST' });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Session confirmed! Patient has been notified.' });
        fetchSessions();
      } else {
        const err = await res.json();
        setToast({ type: 'error', msg: err.error || 'Failed' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setActionLoading(null);
  };

  const handleStart = async (id) => {
    setActionLoading(id);
    const s = allSessions.find((x) => x.id === id);
    const draft = meetDraft[id] !== undefined ? meetDraft[id].trim() : (s?.meet_link || '').trim();
    const body = {};
    if (draft) body.meet_link = draft;
    try {
      const res = await authFetch(`${API_BASE}/counselor/sessions/${id}/start/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Session started! You can message the patient or join the video call.' });
        fetchSessions();
      } else {
        const err = await res.json();
        setToast({ type: 'error', msg: err.error || 'Failed' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setActionLoading(null);
  };

  const handleComplete = async (id) => {
    setActionLoading(id);
    try {
      const res = await authFetch(`${API_BASE}/counselor/sessions/${id}/complete/`, { method: 'POST' });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Session marked complete! Patient can now leave a review.' });
        fetchSessions();
      } else {
        const err = await res.json();
        setToast({ type: 'error', msg: err.error || 'Failed' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setActionLoading(null);
  };

  const copyMeet = (url) => {
    navigator.clipboard.writeText(url).then(
      () => setToast({ type: 'success', msg: 'Link copied' }),
      () => setToast({ type: 'error', msg: 'Could not copy' }),
    );
  };

  const statusIcon = (s) => {
    switch (s) {
      case 'pending':
        return <AlertCircle size={14} />;
      case 'confirmed':
        return <CheckCircle size={14} />;
      case 'in_progress':
        return <Play size={14} />;
      case 'completed':
        return <CheckCircle size={14} />;
      case 'cancelled':
        return <XCircle size={14} />;
      default:
        return null;
    }
  };

  const showMeetBar = (s) =>
    (s.status === 'confirmed' && s.is_paid) || s.status === 'in_progress';

  return (
    <div className="csess-page">
      {toast && <div className={`csess-toast csess-toast--${toast.type}`}>{toast.msg}</div>}

      <header className="csess-header">
        <button type="button" className="csess-back" onClick={() => navigate('/counselor/dashboard')}>
          <ChevronLeft size={20} /> Dashboard
        </button>
        <div className="csess-header__title-row">
          <CalendarDays size={28} />
          <h1>Manage Sessions</h1>
        </div>
        <p className="csess-header__sub">
          Review, confirm and complete patient sessions
          <span className="csess-live">
            <span className="csess-live__dot" /> Live
          </span>
        </p>
      </header>

      <div className="csess-content">
        <div className="csess-tabs">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`csess-tab ${statusFilter === t.value ? 'csess-tab--active' : ''}`}
              onClick={() => setStatusFilter(t.value)}
            >
              {t.label}
              {t.value === 'pending' && counts.pending > 0 && (
                <span className="csess-tab__count">{counts.pending}</span>
              )}
              {t.value === 'in_progress' && counts.in_progress > 0 && (
                <span className="csess-tab__count csess-tab__count--purple">{counts.in_progress}</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="csess-loading">
            <div className="csess-spinner" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="csess-empty">
            <CalendarDays size={48} />
            <h3>No sessions found</h3>
            <p>Sessions booked by users will appear here in real-time</p>
          </div>
        ) : (
          <div className="csess-list">
            {sessions.map((s) => (
              <article key={s.id} className={`csess-card ${s.status === 'pending' ? 'csess-card--pending' : ''}`}>
                <div className="csess-card__left">
                  <div className="csess-card__avatar">{s.patient_initial}</div>
                </div>
                <div className="csess-card__main">
                  <div className="csess-card__row">
                    <div className="csess-card__head">
                      <h2 className="csess-card__name">{s.patient_name}</h2>
                      <span className={`csess-card__status csess-card__status--${s.status}`}>
                        {statusIcon(s.status)} {s.status_display}
                      </span>
                    </div>
                    <div className="csess-card__details">
                      <span>
                        <Mail size={13} /> {s.patient_email}
                      </span>
                      <span>
                        <CalendarDays size={13} /> {s.date}
                      </span>
                      <span>
                        <Clock size={13} /> {s.time}
                      </span>
                      <span>
                        <CreditCard size={13} /> Rs. {s.amount} {s.is_paid ? '(Paid)' : '(Unpaid)'}
                      </span>
                    </div>
                  </div>
                  {s.notes &&
                    (() => {
                      const clean = s.notes.replace(/\n?\[khalti_pidx:[^\]]+\]/g, '').trim();
                      return clean ? <p className="csess-card__notes">{clean}</p> : null;
                    })()}
                  {showMeetBar(s) && (
                    <div className="csess-meet">
                      <div className="csess-meet__label">
                        <Video size={15} />
                        Google Meet
                      </div>
                      <div className="csess-meet__row">
                        <input
                          type="url"
                          className="csess-meet__input"
                          placeholder="https://meet.google.com/xxx-xxxx-xxx"
                          value={meetValue(s)}
                          onChange={(e) => setMeetDraft((d) => ({ ...d, [s.id]: e.target.value }))}
                          autoComplete="off"
                        />
                        <button
                          type="button"
                          className="csess-btn csess-btn--meet-save"
                          onClick={() => handleSaveMeetLink(s.id)}
                          disabled={actionLoading === `meet-${s.id}`}
                        >
                          {actionLoading === `meet-${s.id}` ? 'Saving…' : 'Save'}
                        </button>
                        <a
                          className="csess-btn csess-btn--meet-new"
                          href={MEET_NEW}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={14} /> New
                        </a>
                      </div>
                      {s.meet_link && (
                        <div className="csess-meet__actions">
                          <a
                            className="csess-meet__join"
                            href={s.meet_link}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <Video size={14} /> Join Meet
                          </a>
                          <button type="button" className="csess-meet__copy" onClick={() => copyMeet(s.meet_link)}>
                            <Copy size={14} /> Copy link
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="csess-card__meta">
                    <span>Booked {s.time_ago}</span>
                    {s.has_review && (
                      <span className="csess-card__reviewed">
                        <CheckCircle size={12} /> Reviewed
                      </span>
                    )}
                  </div>
                </div>
                <div className="csess-card__actions">
                  {s.status === 'pending' && (
                    <button
                      type="button"
                      className="csess-btn csess-btn--confirm"
                      onClick={() => handleConfirm(s.id)}
                      disabled={actionLoading === s.id}
                    >
                      <CheckCircle size={16} /> {actionLoading === s.id ? 'Confirming...' : 'Confirm'}
                    </button>
                  )}
                  {s.status === 'confirmed' && !s.is_paid && (
                    <span className="csess-card__waiting">
                      <Clock size={14} /> Waiting for payment
                    </span>
                  )}
                  {s.status === 'confirmed' && s.is_paid && (
                    <button
                      type="button"
                      className="csess-btn csess-btn--start"
                      onClick={() => handleStart(s.id)}
                      disabled={actionLoading === s.id}
                    >
                      <Play size={16} /> {actionLoading === s.id ? 'Starting...' : 'Start Session'}
                    </button>
                  )}
                  {s.status === 'in_progress' && (
                    <>
                      <Link to="/messages" className="csess-btn csess-btn--message" style={{ textDecoration: 'none' }}>
                        <MessageCircle size={16} /> Message
                      </Link>
                      <Link
                        to={`/sessions/${s.id}/record`}
                        className="csess-btn csess-btn--record"
                        style={{ textDecoration: 'none' }}
                      >
                        <FileText size={16} /> Record
                      </Link>
                      <button
                        type="button"
                        className="csess-btn csess-btn--complete"
                        onClick={() => handleComplete(s.id)}
                        disabled={actionLoading === s.id}
                      >
                        <CheckCircle size={16} /> {actionLoading === s.id ? 'Completing...' : 'Complete'}
                      </button>
                    </>
                  )}
                  {s.status === 'completed' && (
                    <Link
                      to={`/sessions/${s.id}/record`}
                      className="csess-btn csess-btn--record"
                      style={{ textDecoration: 'none' }}
                    >
                      <FileText size={16} /> View Record
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
