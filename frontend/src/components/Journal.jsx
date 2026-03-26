import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  BookOpen, Plus, Edit3, Trash2, Save, X, Lock, Globe,
  ChevronLeft, Search, Tag
} from 'lucide-react';
import './Journal.css';

const MOOD_TAGS = [
  { value: 'grateful', label: 'Grateful', color: '#10b981' },
  { value: 'happy', label: 'Happy', color: '#f59e0b' },
  { value: 'calm', label: 'Calm', color: '#6366f1' },
  { value: 'hopeful', label: 'Hopeful', color: '#3b82f6' },
  { value: 'reflective', label: 'Reflective', color: '#8b5cf6' },
  { value: 'anxious', label: 'Anxious', color: '#ef4444' },
  { value: 'sad', label: 'Sad', color: '#64748b' },
  { value: 'stressed', label: 'Stressed', color: '#f97316' },
];

export default function Journal() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('list');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [moodTag, setMoodTag] = useState('');
  const [isPrivate, setIsPrivate] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchEntries();
  }, [user]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchEntries = async () => {
    try {
      const res = await authFetch(`${API_BASE}/journal/`);
      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      }
    } catch { /* offline */ }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      setToast({ type: 'error', msg: 'Title and content are required' });
      return;
    }
    setSaving(true);
    try {
      const url = editingId ? `${API_BASE}/journal/${editingId}/` : `${API_BASE}/journal/`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await authFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content, mood_tag: moodTag, is_private: isPrivate }),
      });
      if (res.ok) {
        setToast({ type: 'success', msg: editingId ? 'Entry updated' : 'Entry saved' });
        resetForm();
        setView('list');
        fetchEntries();
      } else {
        setToast({ type: 'error', msg: 'Failed to save' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    try {
      const res = await authFetch(`${API_BASE}/journal/${id}/`, { method: 'DELETE' });
      if (res.ok) {
        setToast({ type: 'success', msg: 'Entry deleted' });
        if (selectedEntry?.id === id) { setSelectedEntry(null); setView('list'); }
        fetchEntries();
      }
    } catch {
      setToast({ type: 'error', msg: 'Failed to delete' });
    }
  };

  const openEdit = (entry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setContent(entry.content);
    setMoodTag(entry.mood_tag || '');
    setIsPrivate(entry.is_private);
    setView('compose');
  };

  const resetForm = () => {
    setTitle('');
    setContent('');
    setMoodTag('');
    setIsPrivate(true);
    setEditingId(null);
  };

  const filtered = entries.filter(e =>
    e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getMoodInfo = (tag) => MOOD_TAGS.find(m => m.value === tag);

  if (loading) {
    return (
      <div className="journal-page">
        <div className="journal-loading"><div className="journal-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="journal-page">
      {toast && (
        <div className={`journal-toast journal-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <header className="journal-header">
        <button className="journal-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="journal-header__title-row">
          <BookOpen size={28} />
          <h1>My Journal</h1>
        </div>
        <p className="journal-header__subtitle">
          A safe space for your thoughts and reflections
        </p>
      </header>

      {view === 'list' && (
        <div className="journal-list">
          <div className="journal-list__toolbar">
            <div className="journal-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search entries..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="journal-btn journal-btn--primary" onClick={() => { resetForm(); setView('compose'); }}>
              <Plus size={18} /> New Entry
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="journal-empty">
              <BookOpen size={48} />
              <h3>No journal entries yet</h3>
              <p>Start writing to capture your thoughts and feelings</p>
              <button className="journal-btn journal-btn--primary" onClick={() => { resetForm(); setView('compose'); }}>
                <Plus size={18} /> Write First Entry
              </button>
            </div>
          ) : (
            <div className="journal-grid">
              {filtered.map(entry => {
                const mood = getMoodInfo(entry.mood_tag);
                return (
                  <div key={entry.id} className="journal-card" onClick={() => { setSelectedEntry(entry); setView('detail'); }}>
                    <div className="journal-card__top">
                      <h3 className="journal-card__title">{entry.title}</h3>
                      {entry.is_private ? <Lock size={14} /> : <Globe size={14} />}
                    </div>
                    <p className="journal-card__excerpt">
                      {entry.content.length > 120 ? entry.content.slice(0, 120) + '...' : entry.content}
                    </p>
                    <div className="journal-card__footer">
                      {mood && (
                        <span className="journal-card__mood" style={{ background: mood.color + '20', color: mood.color }}>
                          <Tag size={12} /> {mood.label}
                        </span>
                      )}
                      <span className="journal-card__time">{entry.time_ago}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {view === 'detail' && selectedEntry && (
        <div className="journal-detail">
          <button className="journal-back" onClick={() => { setSelectedEntry(null); setView('list'); }}>
            <ChevronLeft size={20} /> Back to entries
          </button>
          <div className="journal-detail__card">
            <div className="journal-detail__header">
              <h2>{selectedEntry.title}</h2>
              <div className="journal-detail__actions">
                <button className="journal-btn journal-btn--icon" onClick={() => openEdit(selectedEntry)}>
                  <Edit3 size={16} />
                </button>
                <button className="journal-btn journal-btn--icon journal-btn--danger" onClick={() => handleDelete(selectedEntry.id)}>
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
            <div className="journal-detail__meta">
              {getMoodInfo(selectedEntry.mood_tag) && (
                <span className="journal-card__mood" style={{
                  background: getMoodInfo(selectedEntry.mood_tag).color + '20',
                  color: getMoodInfo(selectedEntry.mood_tag).color
                }}>
                  <Tag size={12} /> {getMoodInfo(selectedEntry.mood_tag).label}
                </span>
              )}
              <span>{selectedEntry.is_private ? 'Private' : 'Public'}</span>
              <span>{selectedEntry.time_ago}</span>
            </div>
            <div className="journal-detail__content">
              {selectedEntry.content.split('\n').map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        </div>
      )}

      {view === 'compose' && (
        <div className="journal-compose">
          <button className="journal-back" onClick={() => { resetForm(); setView('list'); }}>
            <ChevronLeft size={20} /> Cancel
          </button>
          <div className="journal-compose__card">
            <h2>{editingId ? 'Edit Entry' : 'New Entry'}</h2>
            <div className="journal-compose__field">
              <input
                type="text"
                placeholder="Give your entry a title..."
                value={title}
                onChange={e => setTitle(e.target.value)}
                className="journal-compose__title-input"
              />
            </div>
            <div className="journal-compose__field">
              <textarea
                placeholder="Write your thoughts here..."
                value={content}
                onChange={e => setContent(e.target.value)}
                className="journal-compose__textarea"
                rows={10}
              />
            </div>
            <div className="journal-compose__field">
              <label className="journal-compose__label">How are you feeling?</label>
              <div className="journal-compose__moods">
                {MOOD_TAGS.map(m => (
                  <button
                    key={m.value}
                    type="button"
                    className={`journal-mood-tag ${moodTag === m.value ? 'journal-mood-tag--active' : ''}`}
                    style={moodTag === m.value ? { background: m.color, color: '#fff' } : { borderColor: m.color, color: m.color }}
                    onClick={() => setMoodTag(moodTag === m.value ? '' : m.value)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="journal-compose__field journal-compose__row">
              <label className="journal-compose__toggle">
                <input type="checkbox" checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />
                <span>{isPrivate ? <><Lock size={14} /> Private</> : <><Globe size={14} /> Public</>}</span>
              </label>
              <button className="journal-btn journal-btn--primary" onClick={handleSave} disabled={saving}>
                <Save size={18} /> {saving ? 'Saving...' : 'Save Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
