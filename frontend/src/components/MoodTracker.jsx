import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Smile, ChevronLeft, TrendingUp, Calendar, BarChart3 } from 'lucide-react';
import './MoodTracker.css';

const MOODS = [
  { level: 1, emoji: '\ud83d\ude22', label: 'Very Sad', color: '#ef4444' },
  { level: 2, emoji: '\ud83d\ude1e', label: 'Sad', color: '#f97316' },
  { level: 3, emoji: '\ud83d\ude10', label: 'Neutral', color: '#eab308' },
  { level: 4, emoji: '\ud83d\ude42', label: 'Happy', color: '#22c55e' },
  { level: 5, emoji: '\ud83d\ude04', label: 'Very Happy', color: '#10b981' },
];

export default function MoodTracker() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [tab, setTab] = useState('log');

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchData();
  }, [user]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchData = async () => {
    try {
      const [entriesRes, statsRes] = await Promise.all([
        authFetch(`${API_BASE}/mood-tracker/`),
        authFetch(`${API_BASE}/mood-stats/`),
      ]);
      if (entriesRes.ok) setEntries(await entriesRes.json());
      if (statsRes.ok) setStats(await statsRes.json());
    } catch { /* offline */ }
    setLoading(false);
  };

  const handleLog = async () => {
    if (!selectedMood) {
      setToast({ type: 'error', msg: 'Please select a mood' });
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE}/mood-tracker/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mood_level: selectedMood, notes }),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Mood logged!' });
        setSelectedMood(null);
        setNotes('');
        fetchData();
      } else {
        setToast({ type: 'error', msg: 'Failed to log mood' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setSaving(false);
  };

  const getMoodInfo = (level) => MOODS.find(m => m.level === level);
  const maxDist = stats ? Math.max(...Object.values(stats.distribution || {}), 1) : 1;

  if (loading) {
    return (
      <div className="mood-page">
        <div className="mood-loading"><div className="mood-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="mood-page">
      {toast && (
        <div className={`mood-toast mood-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <header className="mood-header">
        <button className="mood-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="mood-header__title-row">
          <Smile size={28} />
          <h1>Mood Tracker</h1>
        </div>
        <p className="mood-header__sub">Track how you feel each day</p>
      </header>

      <div className="mood-content">
        <div className="mood-tabs">
          <button className={`mood-tab ${tab === 'log' ? 'mood-tab--active' : ''}`} onClick={() => setTab('log')}>
            <Smile size={16} /> Log Mood
          </button>
          <button className={`mood-tab ${tab === 'history' ? 'mood-tab--active' : ''}`} onClick={() => setTab('history')}>
            <Calendar size={16} /> History
          </button>
          <button className={`mood-tab ${tab === 'stats' ? 'mood-tab--active' : ''}`} onClick={() => setTab('stats')}>
            <BarChart3 size={16} /> Stats
          </button>
        </div>

        {tab === 'log' && (
          <div className="mood-log">
            <div className="mood-log__card">
              <h2>How are you feeling today?</h2>
              <div className="mood-selector">
                {MOODS.map(m => (
                  <button
                    key={m.level}
                    className={`mood-selector__btn ${selectedMood === m.level ? 'mood-selector__btn--active' : ''}`}
                    style={selectedMood === m.level ? { borderColor: m.color, background: m.color + '15' } : {}}
                    onClick={() => setSelectedMood(m.level)}
                  >
                    <span className="mood-selector__emoji">{m.emoji}</span>
                    <span className="mood-selector__label">{m.label}</span>
                  </button>
                ))}
              </div>
              <textarea
                className="mood-log__notes"
                placeholder="Any thoughts about today? (optional)"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                rows={3}
              />
              <button className="mood-btn mood-btn--primary" onClick={handleLog} disabled={saving}>
                {saving ? 'Saving...' : 'Log My Mood'}
              </button>
            </div>

            {stats && stats.average_mood && (
              <div className="mood-summary">
                <div className="mood-summary__item">
                  <TrendingUp size={20} />
                  <div>
                    <span className="mood-summary__val">{stats.average_mood}</span>
                    <span className="mood-summary__label">Avg Mood</span>
                  </div>
                </div>
                <div className="mood-summary__item">
                  <Calendar size={20} />
                  <div>
                    <span className="mood-summary__val">{stats.total_entries}</span>
                    <span className="mood-summary__label">Total Entries</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="mood-history">
            {entries.length === 0 ? (
              <div className="mood-empty">
                <Smile size={48} />
                <h3>No entries yet</h3>
                <p>Start logging your mood to see history</p>
              </div>
            ) : (
              <div className="mood-history__list">
                {entries.map(entry => {
                  const info = getMoodInfo(entry.mood_level);
                  return (
                    <div key={entry.id} className="mood-history__item">
                      <div className="mood-history__emoji" style={{ background: info?.color + '15' }}>
                        {info?.emoji}
                      </div>
                      <div className="mood-history__info">
                        <div className="mood-history__top">
                          <span className="mood-history__mood" style={{ color: info?.color }}>{info?.label}</span>
                          <span className="mood-history__date">{entry.date}</span>
                        </div>
                        {entry.notes && <p className="mood-history__notes">{entry.notes}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'stats' && stats && (
          <div className="mood-stats">
            <div className="mood-stats__card">
              <h3>Mood Distribution</h3>
              <div className="mood-chart">
                {MOODS.map(m => {
                  const count = stats.distribution?.[String(m.level)] || 0;
                  const pct = maxDist > 0 ? (count / maxDist) * 100 : 0;
                  return (
                    <div key={m.level} className="mood-chart__row">
                      <span className="mood-chart__emoji">{m.emoji}</span>
                      <div className="mood-chart__bar-bg">
                        <div
                          className="mood-chart__bar"
                          style={{ width: `${pct}%`, background: m.color }}
                        />
                      </div>
                      <span className="mood-chart__count">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mood-stats__card">
              <h3>Recent Trend</h3>
              {stats.recent && stats.recent.length > 0 ? (
                <div className="mood-trend">
                  {stats.recent.map((r, i) => {
                    const info = getMoodInfo(r.mood_level);
                    return (
                      <div key={i} className="mood-trend__point">
                        <span className="mood-trend__dot" style={{ background: info?.color }} />
                        <span className="mood-trend__emoji">{info?.emoji}</span>
                        <span className="mood-trend__date">{r.date}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mood-stats__empty">Log more moods to see trends</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
