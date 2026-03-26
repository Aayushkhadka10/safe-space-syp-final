import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  ChevronLeft, CalendarDays, Clock, CreditCard, CheckCircle, XCircle,
  AlertCircle, Play, Star, MessageSquare, Phone, Video,
  FileText, User as UserIcon,
} from 'lucide-react';
import './SessionRecord.css';

export default function SessionRecord() {
  const { id } = useParams();
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchRecord = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/sessions/${id}/record/`);
      if (res.ok) {
        setRecord(await res.json());
      } else {
        navigate(-1);
      }
    } catch {
      navigate(-1);
    }
    setLoading(false);
  }, [id, authFetch, API_BASE, navigate]);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchRecord();
  }, [user, fetchRecord]);

  if (loading) {
    return (
      <div className="sr-page">
        <div className="sr-loading"><div className="sr-spinner" /></div>
      </div>
    );
  }

  if (!record) return null;

  const statusIcon = {
    pending: <AlertCircle size={16} />,
    confirmed: <CheckCircle size={16} />,
    in_progress: <Play size={16} />,
    completed: <CheckCircle size={16} />,
    cancelled: <XCircle size={16} />,
  };

  const statusColor = {
    pending: '#f59e0b',
    confirmed: '#10b981',
    in_progress: '#8b5cf6',
    completed: '#3b82f6',
    cancelled: '#ef4444',
  };

  const backPath = user?.role === 'counselor' ? '/counselor/sessions' : '/sessions';

  const totalCallDuration = (record.calls || []).reduce((sum, c) => sum + (c.duration_seconds || 0), 0);
  const completedCalls = (record.calls || []).filter(c => c.status === 'completed');
  const msgCount = (record.messages || []).length;

  const formatDur = (s) => {
    if (!s) return '0s';
    const m = Math.floor(s / 60);
    const sec = s % 60;
    if (m === 0) return `${sec}s`;
    if (m < 60) return `${m}m ${sec}s`;
    const h = Math.floor(m / 60);
    return `${h}h ${m % 60}m`;
  };

  return (
    <div className="sr-page">
      <header className="sr-header">
        <button className="sr-back" onClick={() => navigate(backPath)}>
          <ChevronLeft size={20} /> Back to Sessions
        </button>
        <div className="sr-header__title-row">
          <FileText size={28} />
          <h1>Session Record</h1>
        </div>
        <p className="sr-header__sub">
          Complete history and records for this session
        </p>
      </header>

      <div className="sr-content">
        {/* Session Info Card */}
        <div className="sr-info-card">
          <div className="sr-info-card__top">
            <div>
              <h2 className="sr-info-card__name">
                {user?.role === 'counselor' ? record.patient_name : record.therapist_name}
              </h2>
              <span className="sr-info-card__spec">
                {user?.role === 'counselor' ? 'Patient' : record.therapist_specialization}
              </span>
            </div>
            <span
              className="sr-info-card__status"
              style={{ background: statusColor[record.status] + '15', color: statusColor[record.status] }}
            >
              {statusIcon[record.status]} {record.status_display}
            </span>
          </div>

          <div className="sr-info-card__details">
            <div className="sr-info-card__detail">
              <CalendarDays size={16} />
              <span>{record.date}</span>
            </div>
            <div className="sr-info-card__detail">
              <Clock size={16} />
              <span>{record.time} ({record.duration_minutes} min)</span>
            </div>
            <div className="sr-info-card__detail">
              <CreditCard size={16} />
              <span>Rs. {record.amount} {record.is_paid ? '(Paid)' : '(Unpaid)'}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="sr-stats">
            <div className="sr-stat">
              <MessageSquare size={18} />
              <div>
                <span className="sr-stat__value">{msgCount}</span>
                <span className="sr-stat__label">Messages</span>
              </div>
            </div>
            <div className="sr-stat">
              <Phone size={18} />
              <div>
                <span className="sr-stat__value">{completedCalls.length}</span>
                <span className="sr-stat__label">Calls</span>
              </div>
            </div>
            <div className="sr-stat">
              <Clock size={18} />
              <div>
                <span className="sr-stat__value">{formatDur(totalCallDuration)}</span>
                <span className="sr-stat__label">Call Time</span>
              </div>
            </div>
            <div className="sr-stat">
              <Star size={18} />
              <div>
                <span className="sr-stat__value">
                  {record.review_data ? `${record.review_data.rating}/5` : '—'}
                </span>
                <span className="sr-stat__label">Rating</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="sr-tabs">
          <button
            className={`sr-tab ${activeTab === 'overview' ? 'sr-tab--active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <FileText size={16} /> Overview
          </button>
          <button
            className={`sr-tab ${activeTab === 'messages' ? 'sr-tab--active' : ''}`}
            onClick={() => setActiveTab('messages')}
          >
            <MessageSquare size={16} /> Messages
            {msgCount > 0 && <span className="sr-tab__count">{msgCount}</span>}
          </button>
          <button
            className={`sr-tab ${activeTab === 'calls' ? 'sr-tab--active' : ''}`}
            onClick={() => setActiveTab('calls')}
          >
            <Phone size={16} /> Call Logs
            {completedCalls.length > 0 && <span className="sr-tab__count">{completedCalls.length}</span>}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="sr-overview">
            {record.notes && (() => {
              const clean = record.notes.replace(/\n?\[khalti_pidx:[^\]]+\]/g, '').trim();
              return clean ? (
                <div className="sr-section">
                  <h3 className="sr-section__title">Session Notes</h3>
                  <p className="sr-section__text">{clean}</p>
                </div>
              ) : null;
            })()}

            {record.review_data && (
              <div className="sr-section">
                <h3 className="sr-section__title">Review</h3>
                <div className="sr-review">
                  <div className="sr-review__stars">
                    {[1, 2, 3, 4, 5].map(n => (
                      <Star
                        key={n}
                        size={20}
                        fill={n <= record.review_data.rating ? '#f59e0b' : 'none'}
                        stroke="#f59e0b"
                      />
                    ))}
                  </div>
                  {record.review_data.comment && (
                    <p className="sr-review__comment">"{record.review_data.comment}"</p>
                  )}
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="sr-section">
              <h3 className="sr-section__title">Activity Timeline</h3>
              <div className="sr-timeline">
                <div className="sr-timeline__item">
                  <div className="sr-timeline__dot sr-timeline__dot--green" />
                  <div className="sr-timeline__content">
                    <span className="sr-timeline__label">Session created</span>
                    <span className="sr-timeline__time">
                      {new Date(record.created_at).toLocaleString()}
                    </span>
                  </div>
                </div>
                {msgCount > 0 && (
                  <div className="sr-timeline__item">
                    <div className="sr-timeline__dot sr-timeline__dot--purple" />
                    <div className="sr-timeline__content">
                      <span className="sr-timeline__label">{msgCount} messages exchanged</span>
                      <span className="sr-timeline__time">
                        First: {new Date(record.messages[0].created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
                {completedCalls.map((c, i) => (
                  <div key={c.id} className="sr-timeline__item">
                    <div className={`sr-timeline__dot ${c.call_type === 'video' ? 'sr-timeline__dot--blue' : 'sr-timeline__dot--teal'}`} />
                    <div className="sr-timeline__content">
                      <span className="sr-timeline__label">
                        {c.call_type_display} — {formatDur(c.duration_seconds)}
                      </span>
                      <span className="sr-timeline__time">
                        {new Date(c.started_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
                {record.review_data && (
                  <div className="sr-timeline__item">
                    <div className="sr-timeline__dot sr-timeline__dot--yellow" />
                    <div className="sr-timeline__content">
                      <span className="sr-timeline__label">
                        Review submitted — {record.review_data.rating}/5 stars
                      </span>
                      <span className="sr-timeline__time">
                        {new Date(record.review_data.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="sr-messages">
            {msgCount === 0 ? (
              <div className="sr-empty">
                <MessageSquare size={44} strokeWidth={1.3} />
                <h3>No messages</h3>
                <p>No messages were exchanged in this session.</p>
              </div>
            ) : (
              <div className="sr-msg-list">
                {record.messages.map((m, i) => {
                  const showDate = i === 0 ||
                    record.messages[i - 1].created_at?.slice(0, 10) !== m.created_at?.slice(0, 10);
                  return (
                    <React.Fragment key={m.id}>
                      {showDate && (
                        <div className="sr-msg-date">
                          {new Date(m.created_at).toLocaleDateString('en-US', {
                            weekday: 'short', month: 'short', day: 'numeric',
                          })}
                        </div>
                      )}
                      <div className={`sr-msg ${m.is_mine ? 'sr-msg--mine' : 'sr-msg--theirs'}`}>
                        <div className="sr-msg__avatar">{m.sender_initial}</div>
                        <div className="sr-msg__body">
                          <div className="sr-msg__top">
                            <span className="sr-msg__name">{m.sender_name}</span>
                            <span className="sr-msg__time">
                              {new Date(m.created_at).toLocaleTimeString('en-US', {
                                hour: 'numeric', minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="sr-msg__text">{m.content}</p>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'calls' && (
          <div className="sr-calls">
            {(record.calls || []).length === 0 ? (
              <div className="sr-empty">
                <Phone size={44} strokeWidth={1.3} />
                <h3>No call records</h3>
                <p>No calls were made during this session.</p>
              </div>
            ) : (
              <div className="sr-call-list">
                {record.calls.map(c => (
                  <div key={c.id} className={`sr-call-card sr-call-card--${c.status}`}>
                    <div className="sr-call-card__icon">
                      {c.call_type === 'video' ? <Video size={20} /> : <Phone size={20} />}
                    </div>
                    <div className="sr-call-card__body">
                      <div className="sr-call-card__top">
                        <span className="sr-call-card__type">{c.call_type_display}</span>
                        <span className={`sr-call-card__status sr-call-card__status--${c.status}`}>
                          {c.status_display}
                        </span>
                      </div>
                      <div className="sr-call-card__details">
                        <span>
                          {c.is_caller ? `You → ${c.callee_name}` : `${c.caller_name} → You`}
                        </span>
                        {c.duration_seconds > 0 && (
                          <span><Clock size={13} /> {formatDur(c.duration_seconds)}</span>
                        )}
                        <span>
                          {c.started_at
                            ? new Date(c.started_at).toLocaleString()
                            : new Date(c.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
