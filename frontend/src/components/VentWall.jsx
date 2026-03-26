import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Send,
  MessageSquare,
  Clock,
  ArrowLeft,
  Smile,
  ThumbsUp,
  Flame,
  ShieldCheck,
  Loader2,
  EyeOff,
  UserCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './VentWall.css';

const API_BASE = 'http://127.0.0.1:8000/api';

const REACTIONS = [
  { key: 'support', icon: ThumbsUp, label: 'Support' },
  { key: 'love', icon: Heart, label: 'Love' },
  { key: 'feel', icon: Flame, label: 'Feel this' },
];

const FALLBACK_VENTS = [
  {
    id: 101,
    content: "My biggest worry today is feeling burnt out. I've been pushing myself too hard and I can feel it catching up with me.",
    is_anonymous: true,
    author_name: 'Anonymous',
    time_ago: '4 hours ago',
    reactions_support: 12,
    reactions_love: 5,
    reactions_feel: 8,
  },
  {
    id: 102,
    content: "I'm grateful for the sunny weather outside. Sometimes the little things really do make a difference in how you feel.",
    is_anonymous: true,
    author_name: 'Anonymous',
    time_ago: '1 day ago',
    reactions_support: 7,
    reactions_love: 14,
    reactions_feel: 3,
  },
  {
    id: 103,
    content: "Had a rough conversation with a friend today. I know they didn't mean to hurt me but the words still sting.",
    is_anonymous: true,
    author_name: 'Anonymous',
    time_ago: '1 day ago',
    reactions_support: 21,
    reactions_love: 9,
    reactions_feel: 15,
  },
  {
    id: 104,
    content: "Finally went for a walk after weeks of staying indoors. Fresh air really does something to clear your head.",
    is_anonymous: false,
    author_name: 'Sarah',
    time_ago: '2 days ago',
    reactions_support: 18,
    reactions_love: 22,
    reactions_feel: 6,
  },
];

function VentWall() {
  const [ventContent, setVentContent] = useState('');
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPosting, setIsPosting] = useState(false);
  const [warning, setWarning] = useState('');
  const [charCount, setCharCount] = useState(0);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [useApi, setUseApi] = useState(true);
  const { user, getAccessToken } = useAuth();
  const navigate = useNavigate();

  const MAX_CHARS = 500;

  const handleInputChange = (e) => {
    const val = e.target.value;
    if (val.length <= MAX_CHARS) {
      setVentContent(val);
      setCharCount(val.length);
      if (warning) setWarning('');
    }
  };

  const fetchPosts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/vents/`);
      if (!res.ok) throw new Error('API unavailable');
      const data = await res.json();
      setPosts(data);
      setUseApi(true);
    } catch {
      setPosts(FALLBACK_VENTS);
      setUseApi(false);
    }
    setIsLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ventContent.trim()) {
      setWarning('Please write something before posting.');
      return;
    }

    setIsPosting(true);

    if (useApi) {
      try {
        const headers = { 'Content-Type': 'application/json' };
        const token = getAccessToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`${API_BASE}/vents/`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            content: ventContent,
            is_anonymous: isAnonymous,
          }),
        });
        if (!res.ok) throw new Error('Post failed');
        const newPost = await res.json();
        setPosts((prev) => [newPost, ...prev]);
      } catch {
        const fallback = {
          id: Date.now(),
          content: ventContent,
          is_anonymous: isAnonymous,
          author_name: isAnonymous ? 'Anonymous' : (user?.name || 'User'),
          time_ago: 'Just now',
          reactions_support: 0,
          reactions_love: 0,
          reactions_feel: 0,
        };
        setPosts((prev) => [fallback, ...prev]);
      }
    } else {
      const fallback = {
        id: Date.now(),
        content: ventContent,
        is_anonymous: isAnonymous,
        author_name: isAnonymous ? 'Anonymous' : (user?.name || 'User'),
        time_ago: 'Just now',
        reactions_support: 0,
        reactions_love: 0,
        reactions_feel: 0,
      };
      setPosts((prev) => [fallback, ...prev]);
    }

    setVentContent('');
    setCharCount(0);
    setWarning('');
    setIsPosting(false);
  };

  const handleReaction = async (postId, reactionKey) => {
    if (useApi) {
      try {
        const res = await fetch(`${API_BASE}/vents/${postId}/react/${reactionKey}/`, { method: 'POST' });
        if (res.ok) {
          const updated = await res.json();
          setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
          return;
        }
      } catch { /* fall through to local update */ }
    }
    const field = `reactions_${reactionKey}`;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, [field]: (p[field] || 0) + 1 } : p
      )
    );
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  return (
    <div className="page-ventwall">
      {/* ─── Top Bar ─── */}
      <header className="ventwall-header">
        <div className="ventwall-container">
          <div className="ventwall-header__inner">
            <button className="ventwall-header__back" onClick={() => navigate('/')}>
              <ArrowLeft />
            </button>
            <Link to="/" className="ventwall-header__logo">
              <div className="ventwall-header__logo-icon">
                <Heart fill="white" />
              </div>
              <span className="ventwall-header__logo-text">SafeSpace</span>
            </Link>
            <div className="ventwall-header__spacer" />
            {!useApi && (
              <span className="ventwall-header__offline-badge">Offline Mode</span>
            )}
          </div>
        </div>
      </header>

      {/* ─── Page Title ─── */}
      <section className="ventwall-title-section">
        <div className="ventwall-container">
          <div className="ventwall-title__icon">
            <MessageSquare />
          </div>
          <h1 className="ventwall-title">The Vent Wall</h1>
          <p className="ventwall-subtitle">
            A safe space to express what's on your mind. Post anonymously or share your name — the choice is yours.
          </p>
          <div className="ventwall-title__badge">
            <ShieldCheck />
            <span>Your identity is protected unless you choose to share</span>
          </div>
        </div>
      </section>

      {/* ─── Main Content ─── */}
      <main className="ventwall-main">
        <div className="ventwall-container">
          <div className="ventwall-layout">
            {/* ─── Compose Card ─── */}
            <div className="ventwall-compose">
              <div className="ventwall-compose__header">
                <Smile />
                <h2 className="ventwall-compose__title">Share what's on your mind</h2>
              </div>

              {/* Anonymous / Identified Toggle */}
              <div className="ventwall-compose__mode">
                <button
                  type="button"
                  className={`ventwall-compose__mode-btn ${isAnonymous ? 'ventwall-compose__mode-btn--active' : ''}`}
                  onClick={() => setIsAnonymous(true)}
                >
                  <EyeOff />
                  <span>Anonymous</span>
                </button>
                <button
                  type="button"
                  className={`ventwall-compose__mode-btn ${!isAnonymous ? 'ventwall-compose__mode-btn--active' : ''}`}
                  onClick={() => setIsAnonymous(false)}
                >
                  <UserCircle />
                  <span>{user?.name || 'Identified'}</span>
                </button>
              </div>

              {!isAnonymous && !user && (
                <div className="ventwall-compose__login-hint">
                  <p>
                    You need to <Link to="/login">log in</Link> to post with your name.
                    Or post anonymously instead.
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="ventwall-compose__form">
                <div className={`ventwall-compose__textarea-wrap ${warning ? 'ventwall-compose__textarea-wrap--error' : ''}`}>
                  <textarea
                    rows="4"
                    placeholder={isAnonymous
                      ? "What's weighing on you today? No one will know it's you..."
                      : `Posting as ${user?.name || 'yourself'}. What's on your mind?`
                    }
                    value={ventContent}
                    onChange={handleInputChange}
                    className="ventwall-compose__textarea"
                  />
                  <div className="ventwall-compose__footer">
                    <div className="ventwall-compose__footer-left">
                      {warning && <p className="ventwall-compose__warning">{warning}</p>}
                      <span className="ventwall-compose__post-as">
                        Posting as: <strong>{isAnonymous ? 'Anonymous' : (user?.name || 'Guest')}</strong>
                      </span>
                    </div>
                    <span className={`ventwall-compose__char-count ${charCount > MAX_CHARS * 0.9 ? 'ventwall-compose__char-count--near' : ''}`}>
                      {charCount}/{MAX_CHARS}
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  className="ventwall-compose__submit"
                  disabled={!ventContent.trim() || isPosting || (!isAnonymous && !user)}
                >
                  {isPosting ? <Loader2 className="ventwall-compose__btn-spinner" /> : <Send />}
                  {isPosting ? 'Posting...' : 'Post'}
                </button>
              </form>
            </div>

            {/* ─── Feed ─── */}
            <div className="ventwall-feed">
              <div className="ventwall-feed__header">
                <h2 className="ventwall-feed__title">Recent Vents</h2>
                <div className="ventwall-feed__header-right">
                  <span className="ventwall-feed__count">{posts.length} posts</span>
                  <button className="ventwall-feed__refresh" onClick={fetchPosts} title="Refresh">
                    <RefreshCw />
                  </button>
                </div>
              </div>

              {isLoading ? (
                <div className="ventwall-feed__loading">
                  <Loader2 className="ventwall-feed__spinner" />
                  <p>Loading vents...</p>
                </div>
              ) : posts.length === 0 ? (
                <div className="ventwall-feed__empty">
                  <MessageSquare />
                  <p>No vents yet. Be the first to share.</p>
                </div>
              ) : (
                <div className="ventwall-feed__list">
                  {posts.map((post) => (
                    <article key={post.id} className="ventwall-card">
                      <div className={`ventwall-card__avatar ${post.is_anonymous ? '' : 'ventwall-card__avatar--identified'}`}>
                        <span>{post.is_anonymous ? '?' : (post.author_name?.charAt(0)?.toUpperCase() || 'U')}</span>
                      </div>
                      <div className="ventwall-card__body">
                        <div className="ventwall-card__meta">
                          <span className="ventwall-card__author">
                            {post.author_name || 'Anonymous'}
                          </span>
                          {!post.is_anonymous && (
                            <span className="ventwall-card__identified-badge">Identified</span>
                          )}
                          <span className="ventwall-card__dot">·</span>
                          <span className="ventwall-card__time">
                            <Clock />
                            {post.time_ago}
                          </span>
                        </div>
                        <p className="ventwall-card__content">{post.content}</p>
                        <div className="ventwall-card__reactions">
                          {REACTIONS.map((r) => (
                            <button
                              key={r.key}
                              className="ventwall-card__reaction-btn"
                              onClick={() => handleReaction(post.id, r.key)}
                              title={r.label}
                            >
                              <r.icon />
                              <span>{post[`reactions_${r.key}`] || 0}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default VentWall;
