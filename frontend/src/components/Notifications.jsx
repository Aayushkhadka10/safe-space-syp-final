import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Bell, ChevronLeft, CheckCheck, Calendar, XCircle, MessageSquare,
  Heart, AlertCircle, Check
} from 'lucide-react';
import './Notifications.css';

const TYPE_CONFIG = {
  session_booked: { icon: Calendar, color: '#3b82f6', bg: '#eff6ff' },
  session_confirmed: { icon: Check, color: '#10b981', bg: '#ecfdf5' },
  session_cancelled: { icon: XCircle, color: '#ef4444', bg: '#fef2f2' },
  session_reminder: { icon: AlertCircle, color: '#f59e0b', bg: '#fffbeb' },
  vent_reply: { icon: MessageSquare, color: '#8b5cf6', bg: '#f5f3ff' },
  status_like: { icon: Heart, color: '#ec4899', bg: '#fdf2f8' },
  system: { icon: Bell, color: '#64748b', bg: '#f8fafc' },
};

export default function Notifications() {
  const { user, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 8000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchNotifications = async () => {
    try {
      const res = await authFetch(`${API_BASE}/notifications/`);
      if (res.ok) setNotifications(await res.json());
    } catch { /* offline */ }
    setLoading(false);
  };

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
      setToast({ type: 'success', msg: 'All notifications marked as read' });
    } catch {
      setToast({ type: 'error', msg: 'Failed to mark all as read' });
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleClick = (notif) => {
    if (!notif.is_read) markRead(notif.id);
    if (notif.link) navigate(notif.link);
  };

  if (loading) {
    return (
      <div className="notif-page">
        <div className="notif-loading"><div className="notif-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="notif-page">
      {toast && (
        <div className={`notif-toast notif-toast--${toast.type}`}>{toast.msg}</div>
      )}

      <header className="notif-header">
        <button className="notif-back" onClick={() => navigate('/dashboard')}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="notif-header__title-row">
          <Bell size={28} />
          <h1>Notifications</h1>
          {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
        </div>
        <p className="notif-header__sub">Stay updated on your sessions and activity</p>
      </header>

      <div className="notif-content">
        {unreadCount > 0 && (
          <div className="notif-toolbar">
            <button className="notif-mark-all" onClick={markAllRead}>
              <CheckCheck size={16} /> Mark all as read
            </button>
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="notif-empty">
            <Bell size={48} />
            <h3>No notifications</h3>
            <p>You're all caught up! Notifications will appear here when you book sessions, receive replies, and more.</p>
          </div>
        ) : (
          <div className="notif-list">
            {notifications.map(n => {
              const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.system;
              const Icon = config.icon;
              return (
                <div
                  key={n.id}
                  className={`notif-item ${!n.is_read ? 'notif-item--unread' : ''}`}
                  onClick={() => handleClick(n)}
                >
                  <div className="notif-item__icon" style={{ background: config.bg, color: config.color }}>
                    <Icon size={20} />
                  </div>
                  <div className="notif-item__body">
                    <h4 className="notif-item__title">{n.title}</h4>
                    <p className="notif-item__message">{n.message}</p>
                    <span className="notif-item__time">{n.time_ago}</span>
                  </div>
                  {!n.is_read && <div className="notif-item__dot" />}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
