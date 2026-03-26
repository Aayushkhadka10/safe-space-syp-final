import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart, ArrowLeft, LayoutDashboard, MessageSquare, NotebookPen,
  Smile, Users, ShieldCheck, Stethoscope, TrendingUp, Loader2,
  CalendarDays, BookOpen, Activity, Bell, Settings,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Dashboard.css';

function Dashboard() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (user.role === 'counselor') { navigate('/counselor/dashboard'); return; }
    const load = async () => {
      try {
        const res = await authFetch(`${API_BASE}/auth/dashboard/`);
        if (res.ok) setData(await res.json());
      } catch { /* offline */ }
      setIsLoading(false);
    };
    load();
  }, [user]);

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';
  const stats = data?.stats || {};
  const roleLabel = { user: 'User', admin: 'Admin', counselor: 'Counselor' }[user?.role] || 'User';

  const RoleIcon = user?.role === 'admin' ? ShieldCheck : user?.role === 'counselor' ? Stethoscope : Users;

  return (
    <div className="page-dashboard">
      <header className="dash-header">
        <div className="dash-container">
          <div className="dash-header__inner">
            <button type="button" className="dash-header__back" onClick={() => navigate('/')} aria-label="Back to home">
              <ArrowLeft size={18} />
            </button>
            <Link to="/" className="dash-header__logo">
              <div className="dash-header__logo-icon"><Heart fill="white" /></div>
              <span className="dash-header__logo-text">SafeSpace</span>
            </Link>
            <div className="dash-header__spacer" />
            <div className="dash-header__role-badge">
              <RoleIcon />
              <span>{roleLabel}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="dash-main">
        <div className="dash-container">
          <div className="dash-intro">
            <div className="dash-welcome">
              <div className="dash-welcome__avatar">
                {user?.avatar ? (
                  <img src={user.avatar} alt="" />
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <div className="dash-welcome__text">
                <h1 className="dash-welcome__title">Welcome back, {user?.name || 'User'}</h1>
                <p className="dash-welcome__sub">Here is a snapshot of your SafeSpace activity.</p>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="dash-loading">
              <Loader2 className="dash-loading__spinner" />
              <p>Loading dashboard...</p>
            </div>
          ) : (
            <>
              <div className="dash-stats">
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--purple"><MessageSquare /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.vent_count ?? 0}</p>
                    <p className="dash-stat-card__label">My Vents</p>
                  </div>
                </div>
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--blue"><NotebookPen /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.journal_count ?? 0}</p>
                    <p className="dash-stat-card__label">Journal Entries</p>
                  </div>
                </div>
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--green"><Smile /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.mood_count ?? 0}</p>
                    <p className="dash-stat-card__label">Mood Logs</p>
                  </div>
                </div>
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--amber"><TrendingUp /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.avg_mood ?? '—'}</p>
                    <p className="dash-stat-card__label">Avg Mood</p>
                  </div>
                </div>
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--blue"><CalendarDays /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.session_count ?? 0}</p>
                    <p className="dash-stat-card__label">Sessions</p>
                  </div>
                </div>
                <div className="dash-stat-card">
                  <div className="dash-stat-card__icon dash-stat-card__icon--purple"><Activity /></div>
                  <div className="dash-stat-card__info">
                    <p className="dash-stat-card__value">{stats.status_count ?? 0}</p>
                    <p className="dash-stat-card__label">Status Posts</p>
                  </div>
                </div>
              </div>

              {/* Admin-only stats */}
              {user?.role === 'admin' && data?.admin_stats && (
                <div className="dash-section">
                  <h2 className="dash-section__title"><ShieldCheck /> Admin Overview</h2>
                  <div className="dash-stats">
                    <div className="dash-stat-card">
                      <div className="dash-stat-card__icon dash-stat-card__icon--red"><Users /></div>
                      <div className="dash-stat-card__info">
                        <p className="dash-stat-card__value">{data.admin_stats.total_users}</p>
                        <p className="dash-stat-card__label">Total Users</p>
                      </div>
                    </div>
                    <div className="dash-stat-card">
                      <div className="dash-stat-card__icon dash-stat-card__icon--purple"><Stethoscope /></div>
                      <div className="dash-stat-card__info">
                        <p className="dash-stat-card__value">{data.admin_stats.total_counselors}</p>
                        <p className="dash-stat-card__label">Counselors</p>
                      </div>
                    </div>
                    <div className="dash-stat-card">
                      <div className="dash-stat-card__icon dash-stat-card__icon--blue"><MessageSquare /></div>
                      <div className="dash-stat-card__info">
                        <p className="dash-stat-card__value">{data.admin_stats.total_vents}</p>
                        <p className="dash-stat-card__label">Total Vents</p>
                      </div>
                    </div>
                    <div className="dash-stat-card">
                      <div className="dash-stat-card__icon dash-stat-card__icon--green"><NotebookPen /></div>
                      <div className="dash-stat-card__info">
                        <p className="dash-stat-card__value">{data.admin_stats.total_journals}</p>
                        <p className="dash-stat-card__label">Total Journals</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Counselor stats */}
              {user?.role === 'counselor' && data?.counselor_stats && (
                <div className="dash-section">
                  <h2 className="dash-section__title"><Stethoscope /> Counselor Insights</h2>
                  <div className="dash-stats">
                    <div className="dash-stat-card">
                      <div className="dash-stat-card__icon dash-stat-card__icon--purple"><MessageSquare /></div>
                      <div className="dash-stat-card__info">
                        <p className="dash-stat-card__value">{data.counselor_stats.total_public_vents}</p>
                        <p className="dash-stat-card__label">Public Vents</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="dash-section">
                <h2 className="dash-section__title"><LayoutDashboard /> Quick Actions</h2>
                <div className="dash-actions">
                  <Link to="/ventwall" className="dash-action-card">
                    <MessageSquare />
                    <span>Vent Wall</span>
                  </Link>
                  <Link to="/journal" className="dash-action-card">
                    <NotebookPen />
                    <span>Journal</span>
                  </Link>
                  <Link to="/mood" className="dash-action-card">
                    <Smile />
                    <span>Mood Tracker</span>
                  </Link>
                  <Link to="/status" className="dash-action-card">
                    <Activity />
                    <span>Status Feed</span>
                  </Link>
                  <Link to="/sessions" className="dash-action-card">
                    <CalendarDays />
                    <span>Sessions</span>
                  </Link>
                  <Link to="/resources" className="dash-action-card">
                    <BookOpen />
                    <span>Resources</span>
                  </Link>
                  <Link to="/notifications" className="dash-action-card">
                    <Bell />
                    <span>Notifications</span>
                  </Link>
                  <Link to="/profile" className="dash-action-card">
                    <Users />
                    <span>My Profile</span>
                  </Link>
                  <Link to="/settings" className="dash-action-card">
                    <Settings />
                    <span>Settings</span>
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
