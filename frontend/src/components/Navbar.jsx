import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Shield,
  Heart,
  Menu,
  X,
  LayoutDashboard,
  NotebookPen,
  Megaphone,
  Settings,
  LogOut,
  ChevronDown,
  UserCircle,
  Smile,
  CalendarDays,
  Bell,
  Activity,
  Stethoscope,
  UserCog,
  BookOpen,
  CheckCheck,
  Calendar,
  XCircle,
  MessageSquare,
  AlertCircle,
  Check,
  MessageCircle,
} from 'lucide-react';
import './Navbar.css';

const NOTIF_TYPE_CONFIG = {
  session_booked: { icon: Calendar, color: '#3b82f6', bg: '#eff6ff' },
  session_confirmed: { icon: Check, color: '#10b981', bg: '#ecfdf5' },
  session_cancelled: { icon: XCircle, color: '#ef4444', bg: '#fef2f2' },
  session_reminder: { icon: AlertCircle, color: '#f59e0b', bg: '#fffbeb' },
  vent_reply: { icon: MessageSquare, color: '#8b5cf6', bg: '#f5f3ff' },
  status_like: { icon: Heart, color: '#ec4899', bg: '#fdf2f8' },
  system: { icon: Bell, color: '#64748b', bg: '#f8fafc' },
};

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const { user, logout, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  const isHome = location.pathname === '/';

  const NAV_LINKS = isHome
    ? [
        { name: 'Features', href: '#features' },
        { name: 'How it works', href: '#how-it-works' },
        { name: 'Testimonials', href: '#testimonials' },
      ]
    : [];

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await authFetch(`${API_BASE}/notifications/`);
      if (res.ok) setNotifications(await res.json());
    } catch { /* offline */ }
    setNotifLoading(false);
  }, [user, authFetch, API_BASE]);

  useEffect(() => {
    if (!user) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const markRead = async (id) => {
    try {
      await authFetch(`${API_BASE}/notifications/${id}/read/`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch { /* ignore */ }
  };

  const markAllRead = async () => {
    try {
      await authFetch(`${API_BASE}/notifications/mark-all-read/`, { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch { /* ignore */ }
  };

  const handleNotifClick = (notif) => {
    if (!notif.is_read) markRead(notif.id);
    setNotifOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const toggleNotifPanel = () => {
    setNotifOpen(prev => !prev);
    setDropdownOpen(false);
  };

  const userInitial = user?.name?.charAt(0)?.toUpperCase() || '?';
  const role = (user?.role || 'user').toLowerCase();
  const isUser = role === 'user';
  const isCounselor = role === 'counselor';
  const isAdmin = role === 'admin';

  return (
    <nav className={`ss-nav ${isHome ? 'ss-nav--home' : 'ss-nav--inner'}`}>
      <div className="ss-nav__container">
        <div className="ss-nav__inner">
          <Link to="/" className="ss-nav__logo">
            <div className="ss-nav__logo-icon">
              <Heart fill="white" />
            </div>
            <span className="ss-nav__logo-text">SafeSpace</span>
          </Link>

          {NAV_LINKS.length > 0 && (
            <div className="ss-nav__links">
              {NAV_LINKS.map((l) => (
                <a key={l.name} href={l.href} className="ss-nav__link">
                  {l.name}
                </a>
              ))}
            </div>
          )}

          {user ? (
            <div className="ss-nav__user-area">
              {/* Notification Bell */}
              <div className="ss-nav__notif" ref={notifRef}>
                <button className="ss-nav__notif-btn" onClick={toggleNotifPanel} aria-label="Notifications">
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="ss-nav__notif-badge">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="ss-nav__notif-panel">
                    <div className="ss-nav__notif-panel-header">
                      <h3>Notifications</h3>
                      {unreadCount > 0 && (
                        <button className="ss-nav__notif-mark-all" onClick={markAllRead}>
                          <CheckCheck size={14} /> Mark all read
                        </button>
                      )}
                    </div>

                    <div className="ss-nav__notif-panel-body">
                      {notifications.length === 0 ? (
                        <div className="ss-nav__notif-empty">
                          <Bell size={32} strokeWidth={1.5} />
                          <p>No notifications yet</p>
                        </div>
                      ) : (
                        notifications.slice(0, 8).map(n => {
                          const config = NOTIF_TYPE_CONFIG[n.type] || NOTIF_TYPE_CONFIG.system;
                          const Icon = config.icon;
                          return (
                            <div
                              key={n.id}
                              className={`ss-nav__notif-item ${!n.is_read ? 'ss-nav__notif-item--unread' : ''}`}
                              onClick={() => handleNotifClick(n)}
                            >
                              <div className="ss-nav__notif-item-icon" style={{ background: config.bg, color: config.color }}>
                                <Icon size={16} />
                              </div>
                              <div className="ss-nav__notif-item-body">
                                <p className="ss-nav__notif-item-title">{n.title}</p>
                                <p className="ss-nav__notif-item-time">{n.time_ago}</p>
                              </div>
                              {!n.is_read && <span className="ss-nav__notif-item-dot" />}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {notifications.length > 0 && (
                      <Link
                        to="/notifications"
                        className="ss-nav__notif-panel-footer"
                        onClick={() => setNotifOpen(false)}
                      >
                        View all notifications
                      </Link>
                    )}
                  </div>
                )}
              </div>

              {/* User Dropdown */}
              <div className="ss-nav__user" ref={dropdownRef}>
              <button
                className="ss-nav__user-btn"
                onClick={() => { setDropdownOpen(!dropdownOpen); setNotifOpen(false); }}
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="ss-nav__user-avatar" />
                ) : (
                  <div className="ss-nav__user-avatar-placeholder">{userInitial}</div>
                )}
                <span className="ss-nav__user-name">{user.name}</span>
                <ChevronDown className={`ss-nav__user-chevron ${dropdownOpen ? 'ss-nav__user-chevron--open' : ''}`} />
              </button>

              {dropdownOpen && (
                <div className="ss-nav__dropdown">
                  <div className="ss-nav__dropdown-header">
                    <div className="ss-nav__dropdown-header-row">
                      {user.avatar ? (
                        <img src={user.avatar} alt="" className="ss-nav__dropdown-avatar" />
                      ) : (
                        <div className="ss-nav__dropdown-avatar-placeholder">{userInitial}</div>
                      )}
                      <div>
                        <p className="ss-nav__dropdown-name">{user.name}</p>
                        <p className="ss-nav__dropdown-email">{user.email}</p>
                      </div>
                    </div>
                  </div>
                  <div className="ss-nav__dropdown-divider" />

                  <Link to={isCounselor ? '/counselor/dashboard' : '/dashboard'} className="ss-nav__dropdown-item">
                    <LayoutDashboard /> Dashboard
                  </Link>
                  {isCounselor ? (
                    <>
                      <Link to="/counselor/profile" className="ss-nav__dropdown-item">
                        <UserCog /> My Profile
                      </Link>
                      <div className="ss-nav__dropdown-divider" />
                      <Link to="/counselor/sessions" className="ss-nav__dropdown-item">
                        <Stethoscope /> Manage Sessions
                      </Link>
                    </>
                  ) : (
                    <Link to="/profile" className="ss-nav__dropdown-item">
                      <UserCircle /> My Profile
                    </Link>
                  )}

                  {(isUser || isCounselor) && (
                    <>
                      <div className="ss-nav__dropdown-divider" />
                      <Link to="/ventwall" className="ss-nav__dropdown-item">
                        <Megaphone /> Vent Wall
                      </Link>
                      <Link to="/resources" className="ss-nav__dropdown-item">
                        <BookOpen /> Resources
                      </Link>
                      <Link to="/notifications" className="ss-nav__dropdown-item">
                        <Bell /> Notifications
                      </Link>
                      <Link to="/messages" className="ss-nav__dropdown-item">
                        <MessageCircle /> Messages
                      </Link>
                    </>
                  )}

                  {isUser && (
                    <>
                      <div className="ss-nav__dropdown-divider" />
                      <Link to="/journal" className="ss-nav__dropdown-item">
                        <NotebookPen /> Journal
                      </Link>
                      <Link to="/mood" className="ss-nav__dropdown-item">
                        <Smile /> Mood Tracker
                      </Link>
                      <Link to="/status" className="ss-nav__dropdown-item">
                        <Activity /> Status Feed
                      </Link>
                      <Link to="/sessions" className="ss-nav__dropdown-item">
                        <CalendarDays /> Book Sessions
                      </Link>
                    </>
                  )}

                  {isAdmin && (
                    <>
                      <div className="ss-nav__dropdown-divider" />
                      <a href="http://127.0.0.1:8000/admin/" className="ss-nav__dropdown-item" target="_blank" rel="noopener noreferrer">
                        <Shield /> Admin Panel
                      </a>
                    </>
                  )}

                  <div className="ss-nav__dropdown-divider" />
                  <Link to="/settings" className="ss-nav__dropdown-item">
                    <Settings /> Settings
                  </Link>
                  <div className="ss-nav__dropdown-divider" />
                  <button className="ss-nav__dropdown-item ss-nav__dropdown-item--danger" onClick={handleLogout}>
                    <LogOut /> Log Out
                  </button>
                </div>
              )}
              </div>
            </div>
          ) : (
            <div className="ss-nav__auth">
              <Link to="/login" className="ss-nav__login-btn">Log in</Link>
              <Link to="/register" className="ss-nav__cta-btn">Get Started Free</Link>
            </div>
          )}

          <button
            className="ss-nav__hamburger"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="ss-nav__mobile">
          {NAV_LINKS.map((l) => (
            <a key={l.name} href={l.href} className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
              {l.name}
            </a>
          ))}

          {user ? (
            <div className="ss-nav__mobile-user">
              <div className="ss-nav__mobile-user-info">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="ss-nav__user-avatar" />
                ) : (
                  <div className="ss-nav__user-avatar-placeholder">{userInitial}</div>
                )}
                <div>
                  <p className="ss-nav__mobile-user-name">{user.name}</p>
                  <p className="ss-nav__mobile-user-email">{user.email}</p>
                </div>
              </div>
              <Link to={isCounselor ? '/counselor/dashboard' : '/dashboard'} className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                Dashboard
              </Link>
              {isCounselor ? (
                <>
                  <Link to="/counselor/profile" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    My Profile
                  </Link>
                  <Link to="/counselor/sessions" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Manage Sessions
                  </Link>
                </>
              ) : (
                <Link to="/profile" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                  My Profile
                </Link>
              )}
              {(isUser || isCounselor) && (
                <>
                  <Link to="/ventwall" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Vent Wall
                  </Link>
                  <Link to="/resources" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Resources
                  </Link>
                  <Link to="/notifications" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Notifications
                    {unreadCount > 0 && (
                      <span className="ss-nav__mobile-notif-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
                    )}
                  </Link>
                  <Link to="/messages" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Messages
                  </Link>
                </>
              )}
              {isUser && (
                <>
                  <Link to="/journal" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Journal
                  </Link>
                  <Link to="/mood" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Mood Tracker
                  </Link>
                  <Link to="/status" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Status Feed
                  </Link>
                  <Link to="/sessions" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                    Book Sessions
                  </Link>
                </>
              )}
              {isAdmin && (
                <a href="http://127.0.0.1:8000/admin/" className="ss-nav__mobile-link" target="_blank" rel="noopener noreferrer" onClick={() => setMobileMenuOpen(false)}>
                  Admin Panel
                </a>
              )}
              <Link to="/settings" className="ss-nav__mobile-link" onClick={() => setMobileMenuOpen(false)}>
                Settings
              </Link>
              <button className="ss-nav__mobile-logout" onClick={() => { handleLogout(); setMobileMenuOpen(false); }}>
                Log Out
              </button>
            </div>
          ) : (
            <div className="ss-nav__mobile-actions">
              <Link to="/login" className="ss-nav__mobile-login" onClick={() => setMobileMenuOpen(false)}>Log in</Link>
              <Link to="/register" className="ss-nav__mobile-cta" onClick={() => setMobileMenuOpen(false)}>Get Started Free</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
