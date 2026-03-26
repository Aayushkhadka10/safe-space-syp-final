import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  MessageCircle, Heart, ChevronLeft, Globe, Lock, Send, Smile
} from 'lucide-react';
import './StatusFeed.css';

const MOODS = [
  { value: 'great', label: 'Feeling Great', emoji: '\u2728' },
  { value: 'good', label: 'Feeling Good', emoji: '\ud83d\ude0a' },
  { value: 'okay', label: 'Doing Okay', emoji: '\ud83d\ude42' },
  { value: 'low', label: 'Feeling Low', emoji: '\ud83d\ude14' },
  { value: 'struggling', label: 'Struggling', emoji: '\ud83d\udcaa' },
];

export default function StatusFeed() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [posting, setPosting] = useState(false);
  const [viewFilter, setViewFilter] = useState('global');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchPosts();
  }, [user, viewFilter]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchPosts = async () => {
    try {
      const res = await authFetch(`${API_BASE}/status/?view=${viewFilter}`);
      if (res.ok) setPosts(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  };

  const handlePost = async () => {
    if (!content.trim()) {
      setToast({ type: 'error', msg: 'Please write something' });
      return;
    }
    setPosting(true);
    try {
      const res = await authFetch(`${API_BASE}/status/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, mood, is_private: isPrivate }),
      });
      if (res.ok) {
        setContent('');
        setMood('');
        setIsPrivate(false);
        setToast({ type: 'success', msg: 'Status posted!' });
        fetchPosts();
      } else {
        setToast({ type: 'error', msg: 'Failed to post' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setPosting(false);
  };

  const handleLike = async (id) => {
    try {
      const res = await authFetch(`${API_BASE}/status/${id}/like/`, { method: 'POST' });
      if (res.ok) {
        const updated = await res.json();
        setPosts(prev => prev.map(p => p.id === id ? updated : p));
      }
    } catch { /* ignore */ }
  };

  const getMoodInfo = (val) => MOODS.find(m => m.value === val);

  return (
    <div className="status-page">
      {toast && (
        <div className={`status-toast status-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <header className="status-header">
        <button className="status-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="status-header__title-row">
          <MessageCircle size={28} />
          <h1>Status Feed</h1>
        </div>
        <p className="status-header__sub">Share how you're doing with the community</p>
      </header>

      <div className="status-content">
        {/* Compose */}
        <div className="status-compose">
          <div className="status-compose__avatar">
            {user?.avatar ? (
              <img src={user.avatar} alt="" />
            ) : (
              <span>{(user?.name || 'U')[0].toUpperCase()}</span>
            )}
          </div>
          <div className="status-compose__body">
            <textarea
              placeholder="How are you feeling today?"
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={3}
            />
            <div className="status-compose__options">
              <div className="status-compose__moods">
                {MOODS.map(m => (
                  <button
                    key={m.value}
                    className={`status-mood-btn ${mood === m.value ? 'status-mood-btn--active' : ''}`}
                    onClick={() => setMood(mood === m.value ? '' : m.value)}
                    title={m.label}
                  >
                    {m.emoji}
                  </button>
                ))}
              </div>
              <div className="status-compose__actions">
                <button
                  className={`status-privacy-btn ${isPrivate ? 'status-privacy-btn--private' : ''}`}
                  onClick={() => setIsPrivate(!isPrivate)}
                >
                  {isPrivate ? <><Lock size={14} /> Private</> : <><Globe size={14} /> Public</>}
                </button>
                <button className="status-post-btn" onClick={handlePost} disabled={posting}>
                  <Send size={16} /> {posting ? 'Posting...' : 'Post'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="status-view-toggle">
          <button className={`status-view-btn ${viewFilter === 'global' ? 'status-view-btn--active' : ''}`} onClick={() => setViewFilter('global')}>
            <Globe size={16} /> Global Feed
          </button>
          <button className={`status-view-btn ${viewFilter === 'mine' ? 'status-view-btn--active' : ''}`} onClick={() => setViewFilter('mine')}>
            <Smile size={16} /> My Posts
          </button>
        </div>

        {/* Posts */}
        {loading ? (
          <div className="status-loading"><div className="status-spinner" /></div>
        ) : posts.length === 0 ? (
          <div className="status-empty">
            <MessageCircle size={48} />
            <h3>{viewFilter === 'mine' ? 'No posts yet' : 'Feed is empty'}</h3>
            <p>Be the first to share how you're feeling</p>
          </div>
        ) : (
          <div className="status-feed">
            {posts.map(post => {
              const moodInfo = getMoodInfo(post.mood);
              return (
                <div key={post.id} className="status-card">
                  <div className="status-card__header">
                    <div className="status-card__avatar">
                      <span>{post.author_initial}</span>
                    </div>
                    <div className="status-card__meta">
                      <span className="status-card__name">{post.author_name}</span>
                      <span className="status-card__time">{post.time_ago}</span>
                    </div>
                    {post.is_private && (
                      <span className="status-card__private"><Lock size={12} /> Private</span>
                    )}
                  </div>
                  {moodInfo && (
                    <div className="status-card__mood">
                      {moodInfo.emoji} {moodInfo.label}
                    </div>
                  )}
                  <p className="status-card__content">{post.content}</p>
                  <div className="status-card__footer">
                    <button className="status-like-btn" onClick={() => handleLike(post.id)}>
                      <Heart size={16} /> {post.likes > 0 && post.likes}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
