import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ArrowLeft, Save, Loader2, CheckCircle, XCircle, UserCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import './MyProfile.css';

function MyProfile() {
  const { user, login, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', first_name: '', last_name: '', email: '', phone: '', bio: '' });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    const load = async () => {
      try {
        const res = await authFetch(`${API_BASE}/auth/profile/`);
        if (res.ok) {
          const data = await res.json();
          setForm({
            username: data.username || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            email: data.email || '',
            phone: data.phone || '',
            bio: data.bio || '',
          });
        }
      } catch { /* offline */ }
      setIsLoading(false);
    };
    load();
  }, [user]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleChange = (field, val) => setForm((p) => ({ ...p, [field]: val }));

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await authFetch(`${API_BASE}/auth/profile/`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = await res.json();
        const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.username || user.name;
        const updatedUser = {
          ...user,
          username: data.username,
          name: fullName,
          email: data.email,
        };
        login(updatedUser);
        setToast({ type: 'success', message: 'Profile updated successfully!' });
      } else {
        const err = await res.json();
        setToast({ type: 'error', message: Object.values(err).flat().join(' ') || 'Update failed' });
      }
    } catch {
      setToast({ type: 'error', message: 'Cannot connect to server' });
    }
    setIsSaving(false);
  };

  const initial = user?.name?.charAt(0)?.toUpperCase() || '?';

  return (
    <div className="page-profile">
      {toast && (
        <div className={`profile-toast ${toast.type === 'success' ? 'profile-toast--success' : 'profile-toast--error'}`}>
          {toast.type === 'success' ? <CheckCircle /> : <XCircle />}
          <span>{toast.message}</span>
        </div>
      )}

      <header className="profile-header">
        <div className="profile-container">
          <div className="profile-header__inner">
            <button className="profile-header__back" onClick={() => navigate(-1)}>
              <ArrowLeft />
            </button>
            <Link to="/" className="profile-header__logo">
              <div className="profile-header__logo-icon"><Heart fill="white" /></div>
              <span className="profile-header__logo-text">SafeSpace</span>
            </Link>
            <div className="profile-header__spacer" />
          </div>
        </div>
      </header>

      <main className="profile-main">
        <div className="profile-container">
          <div className="profile-card">
            <div className="profile-card__head">
              <div className="profile-card__avatar">
                {user?.avatar ? <img src={user.avatar} alt="" /> : <span>{initial}</span>}
              </div>
              <div>
                <h1 className="profile-card__name">{user?.name}</h1>
                <p className="profile-card__role">{user?.role === 'admin' ? 'Admin' : user?.role === 'counselor' ? 'Counselor' : 'User'} · @{user?.username}</p>
              </div>
            </div>

            {isLoading ? (
              <div className="profile-loading">
                <Loader2 className="profile-loading__spinner" />
                <p>Loading profile...</p>
              </div>
            ) : (
              <form onSubmit={handleSave} className="profile-form">
                <div className="profile-form__row">
                  <div className="profile-form__group">
                    <label className="profile-form__label">First Name</label>
                    <input className="profile-form__input" value={form.first_name} onChange={(e) => handleChange('first_name', e.target.value)} />
                  </div>
                  <div className="profile-form__group">
                    <label className="profile-form__label">Last Name</label>
                    <input className="profile-form__input" value={form.last_name} onChange={(e) => handleChange('last_name', e.target.value)} />
                  </div>
                </div>

                <div className="profile-form__group">
                  <label className="profile-form__label">Username</label>
                  <input className="profile-form__input" value={form.username} onChange={(e) => handleChange('username', e.target.value)} placeholder="your_username" />
                </div>

                <div className="profile-form__group">
                  <label className="profile-form__label">Email</label>
                  <input className="profile-form__input" type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
                </div>

                <div className="profile-form__group">
                  <label className="profile-form__label">Phone</label>
                  <input className="profile-form__input" type="tel" placeholder="Your phone number" value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} />
                </div>

                <div className="profile-form__group">
                  <label className="profile-form__label">Bio</label>
                  <textarea className="profile-form__textarea" rows="3" placeholder="Tell us a bit about yourself..." value={form.bio} onChange={(e) => handleChange('bio', e.target.value)} />
                </div>

                <button type="submit" className="profile-form__submit" disabled={isSaving}>
                  {isSaving ? <Loader2 className="profile-form__btn-spin" /> : <Save />}
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default MyProfile;
