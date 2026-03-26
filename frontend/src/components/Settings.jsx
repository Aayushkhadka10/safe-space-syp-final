import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart, ArrowLeft, Save, Loader2, CheckCircle, XCircle,
  Mail, Lock, Eye, EyeOff, LogOut,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './Settings.css';

function Settings() {
  const { user, login, logout, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user?.email || '');
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) navigate('/login');
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (newPassword && newPassword.length < 8) {
      setToast({ type: 'error', message: 'Password must be at least 8 characters' });
      return;
    }
    setIsSaving(true);
    try {
      const body = { email };
      if (newPassword) body.new_password = newPassword;

      const res = await authFetch(`${API_BASE}/auth/settings/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        login({ ...user, email });
        setNewPassword('');
        setToast({ type: 'success', message: 'Settings saved!' });
      } else {
        const err = await res.json();
        setToast({ type: 'error', message: Object.values(err).flat().join(' ') || 'Save failed' });
      }
    } catch {
      setToast({ type: 'error', message: 'Cannot connect to server' });
    }
    setIsSaving(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="page-settings">
      {toast && (
        <div className={`settings-toast ${toast.type === 'success' ? 'settings-toast--success' : 'settings-toast--error'}`}>
          {toast.type === 'success' ? <CheckCircle /> : <XCircle />}
          <span>{toast.message}</span>
        </div>
      )}

      <header className="settings-header">
        <div className="settings-container">
          <div className="settings-header__inner">
            <button className="settings-header__back" onClick={() => navigate(-1)}>
              <ArrowLeft />
            </button>
            <Link to="/" className="settings-header__logo">
              <div className="settings-header__logo-icon"><Heart fill="white" /></div>
              <span className="settings-header__logo-text">SafeSpace</span>
            </Link>
            <div className="settings-header__spacer" />
          </div>
        </div>
      </header>

      <main className="settings-main">
        <div className="settings-container">
          <h1 className="settings-title">Account Settings</h1>

          <div className="settings-card">
            <h2 className="settings-card__title">Email & Password</h2>
            <form onSubmit={handleSave} className="settings-form">
              <div className="settings-form__group">
                <label className="settings-form__label">Email Address</label>
                <div className="settings-form__input-wrap">
                  <span className="settings-form__icon"><Mail /></span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="settings-form__input"
                  />
                </div>
              </div>

              <div className="settings-form__group">
                <label className="settings-form__label">New Password <span className="settings-form__optional">(leave blank to keep current)</span></label>
                <div className="settings-form__input-wrap">
                  <span className="settings-form__icon"><Lock /></span>
                  <input
                    type={showPw ? 'text' : 'password'}
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="settings-form__input settings-form__input--has-toggle"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="settings-form__toggle">
                    {showPw ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>

              <button type="submit" className="settings-form__submit" disabled={isSaving}>
                {isSaving ? <Loader2 className="settings-form__btn-spin" /> : <Save />}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          <div className="settings-card settings-card--danger">
            <h2 className="settings-card__title">Session</h2>
            <p className="settings-card__desc">Sign out of your SafeSpace account on this device.</p>
            <button className="settings-card__logout" onClick={handleLogout}>
              <LogOut /> Log Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Settings;
