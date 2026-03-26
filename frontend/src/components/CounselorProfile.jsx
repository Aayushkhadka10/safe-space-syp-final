import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  UserCog, ChevronLeft, Save, MapPin, Phone, Mail, DollarSign,
  Clock, Stethoscope, Star, ToggleLeft, ToggleRight, UserCircle
} from 'lucide-react';
import './CounselorProfile.css';

const SPECIALIZATIONS = [
  { value: 'anxiety', label: 'Anxiety' },
  { value: 'depression', label: 'Depression' },
  { value: 'trauma', label: 'Trauma' },
  { value: 'relationship', label: 'Relationship' },
  { value: 'addiction', label: 'Addiction' },
  { value: 'child', label: 'Child Psychology' },
  { value: 'general', label: 'General Counseling' },
];

export default function CounselorProfile() {
  const { user, login, authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState({
    username: '',
    first_name: '',
    last_name: '',
    account_email: '',
    name: '',
    specialization: 'general',
    bio: '',
    experience_years: 1,
    phone: '',
    email: '',
    location: '',
    consultation_fee: 100,
    is_available: true,
  });

  const [profileData, setProfileData] = useState(null);

  useEffect(() => {
    if (!user || user.role !== 'counselor') { navigate('/dashboard'); return; }
    fetchProfile();
  }, [user]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const fetchProfile = async () => {
    try {
      const res = await authFetch(`${API_BASE}/counselor/profile/`);
      if (res.ok) {
        const data = await res.json();
        if (data.has_profile === false) {
          setIsNew(true);
          setForm(prev => ({
            ...prev,
            username: data.username || user?.username || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            account_email: data.account_email || user?.email || '',
            name: user?.name || '',
            email: user?.email || '',
          }));
        } else {
          setProfileData(data);
          setForm({
            username: data.username || user?.username || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            account_email: data.account_email || user?.email || '',
            name: data.name || '',
            specialization: data.specialization || 'general',
            bio: data.bio || '',
            experience_years: data.experience_years || 1,
            phone: data.phone || '',
            email: data.email || '',
            location: data.location || '',
            consultation_fee: data.consultation_fee || 100,
            is_available: data.is_available ?? true,
          });
        }
      } else {
        setIsNew(true);
        setForm(prev => ({
          ...prev,
          username: user?.username || '',
          first_name: '',
          last_name: '',
          account_email: user?.email || '',
          name: user?.name || '',
          email: user?.email || '',
        }));
      }
    } catch {
      setIsNew(true);
    }
    setLoading(false);
  };

  const handleChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.bio.trim() || !form.location.trim()) {
      setToast({ type: 'error', msg: 'Name, bio and location are required' });
      return;
    }
    setSaving(true);
    try {
      const res = await authFetch(`${API_BASE}/counselor/profile/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const data = await res.json();
        setProfileData(data);
        setIsNew(false);
        const fullName = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.name || user.name;
        login({
          ...user,
          username: data.username || user.username,
          name: fullName,
          email: data.account_email || user.email,
        });
        setToast({ type: 'success', msg: isNew ? 'Profile created!' : 'Profile updated!' });
      } else {
        const err = await res.json();
        const msg = Object.values(err).flat().join(', ');
        setToast({ type: 'error', msg: msg || 'Failed to save' });
      }
    } catch {
      setToast({ type: 'error', msg: 'Network error' });
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="cprofile-page">
        <div className="cprofile-loading"><div className="cprofile-spinner" /></div>
      </div>
    );
  }

  return (
    <div className="cprofile-page">
      {toast && <div className={`cprofile-toast cprofile-toast--${toast.type}`}>{toast.msg}</div>}

      <header className="cprofile-header">
        <button className="cprofile-back" onClick={() => navigate('/counselor/dashboard')}>
          <ChevronLeft size={20} /> Dashboard
        </button>
        <div className="cprofile-header__title-row">
          <UserCog size={28} />
          <h1>{isNew ? 'Set Up Your Profile' : 'Edit Profile'}</h1>
        </div>
        <p className="cprofile-header__sub">
          {isNew
            ? 'Create your professional profile so users can find and book sessions with you'
            : 'Keep your profile up-to-date to attract more clients'}
        </p>
      </header>

      <div className="cprofile-content">
        {/* Stats bar if existing */}
        {profileData && (
          <div className="cprofile-stats-bar">
            <div className="cprofile-stat">
              <Star size={16} fill="#f59e0b" stroke="#f59e0b" />
              <span>{profileData.average_rating || '0.0'} ({profileData.review_count || 0} reviews)</span>
            </div>
            <div className="cprofile-stat">
              <Stethoscope size={16} />
              <span>{profileData.specialization_display}</span>
            </div>
          </div>
        )}

        <div className="cprofile-card">
          <h3 className="cprofile-section-title">Account Details</h3>
          <div className="cprofile-grid">
            <div className="cprofile-field">
              <label><UserCircle size={14} /> Username</label>
              <input type="text" value={form.username} onChange={e => handleChange('username', e.target.value)} placeholder="your_username" />
            </div>

            <div className="cprofile-field">
              <label><Mail size={14} /> Account Email</label>
              <input type="email" value={form.account_email} onChange={e => handleChange('account_email', e.target.value)} placeholder="you@example.com" />
            </div>

            <div className="cprofile-field">
              <label><UserCircle size={14} /> First Name</label>
              <input type="text" value={form.first_name} onChange={e => handleChange('first_name', e.target.value)} placeholder="First name" />
            </div>

            <div className="cprofile-field">
              <label><UserCircle size={14} /> Last Name</label>
              <input type="text" value={form.last_name} onChange={e => handleChange('last_name', e.target.value)} placeholder="Last name" />
            </div>
          </div>

          <h3 className="cprofile-section-title" style={{ marginTop: '24px' }}>Professional Profile</h3>
          <div className="cprofile-grid">
            <div className="cprofile-field">
              <label><UserCog size={14} /> Display Name</label>
              <input type="text" value={form.name} onChange={e => handleChange('name', e.target.value)} placeholder="Dr. John Smith" />
            </div>

            <div className="cprofile-field">
              <label><Stethoscope size={14} /> Specialization</label>
              <select value={form.specialization} onChange={e => handleChange('specialization', e.target.value)}>
                {SPECIALIZATIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            <div className="cprofile-field cprofile-field--full">
              <label>Bio / About</label>
              <textarea
                value={form.bio}
                onChange={e => handleChange('bio', e.target.value)}
                placeholder="Tell patients about your experience, approach, and specialization..."
                rows={4}
              />
            </div>

            <div className="cprofile-field">
              <label><Clock size={14} /> Years of Experience</label>
              <input type="number" min={0} max={50} value={form.experience_years} onChange={e => handleChange('experience_years', parseInt(e.target.value) || 0)} />
            </div>

            <div className="cprofile-field">
              <label><DollarSign size={14} /> Consultation Fee (Rs.)</label>
              <input type="number" min={0} step={10} value={form.consultation_fee} onChange={e => handleChange('consultation_fee', parseFloat(e.target.value) || 0)} />
            </div>

            <div className="cprofile-field">
              <label><Phone size={14} /> Phone</label>
              <input type="text" value={form.phone} onChange={e => handleChange('phone', e.target.value)} placeholder="+1-555-0100" />
            </div>

            <div className="cprofile-field">
              <label><Mail size={14} /> Contact Email</label>
              <input type="email" value={form.email} onChange={e => handleChange('email', e.target.value)} placeholder="you@example.com" />
            </div>

            <div className="cprofile-field cprofile-field--full">
              <label><MapPin size={14} /> Location</label>
              <input type="text" value={form.location} onChange={e => handleChange('location', e.target.value)} placeholder="City, State" />
            </div>
          </div>

          <div className="cprofile-availability">
            <button
              className={`cprofile-avail-btn ${form.is_available ? 'cprofile-avail-btn--on' : 'cprofile-avail-btn--off'}`}
              onClick={() => handleChange('is_available', !form.is_available)}
            >
              {form.is_available ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
              {form.is_available ? 'Available for Bookings' : 'Not Available'}
            </button>
          </div>

          <button className="cprofile-save-btn" onClick={handleSave} disabled={saving}>
            <Save size={18} /> {saving ? 'Saving...' : isNew ? 'Create Profile' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
