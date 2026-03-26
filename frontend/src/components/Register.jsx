import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Mail, Lock, Eye, EyeOff, User, ArrowRight, Check, CheckCircle, XCircle, Stethoscope } from 'lucide-react';
import './Register.css';

const PASSWORD_RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'Contains a number', test: (p) => /\d/.test(p) },
  { label: 'Contains uppercase letter', test: (p) => /[A-Z]/.test(p) },
];

function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [role, setRole] = useState('user');
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();

  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const allRulesPass = PASSWORD_RULES.every((r) => r.test(password));

  const confirmClass = confirmPassword
    ? passwordsMatch
      ? 'register-form__input--match'
      : 'register-form__input--mismatch'
    : '';

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setToast({ type: 'error', message: 'Passwords do not match!' });
      return;
    }

    setIsLoading(true);

    const nameParts = name.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';
    const username = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');

    try {
      const res = await fetch('http://127.0.0.1:8000/api/auth/register/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          confirm_password: confirmPassword,
          first_name: firstName,
          last_name: lastName,
          role,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        const errorMsg = Object.values(data).flat().join(' ') || 'Registration failed';
        setToast({ type: 'error', message: errorMsg });
        setIsLoading(false);
        return;
      }

      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setIsLoading(false);

      setToast({ type: 'success', message: 'Account created! Redirecting to login...' });
      setTimeout(() => navigate('/login'), 1500);
    } catch {
      setToast({ type: 'error', message: 'Cannot connect to server. Please try again.' });
      setIsLoading(false);
    }
  };

  return (
    <div className="page-register">
      {/* ─── Toast ─── */}
      {toast && (
        <div className={`register-toast ${toast.type === 'success' ? 'register-toast--success' : 'register-toast--error'}`}>
          {toast.type === 'success' ? <CheckCircle /> : <XCircle />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ─── Left — Form Panel ─── */}
      <div className="register-form-panel">
        <div className="register-form__wrapper">
          <Link to="/" className="register-form__mobile-logo">
            <div className="register-form__mobile-logo-icon">
              <Heart fill="white" />
            </div>
            <span className="register-form__mobile-logo-text">SafeSpace</span>
          </Link>

          <div className="register-form__header">
            <h1 className="register-form__title">Create your account</h1>
            <p className="register-form__subtitle">
              Already have an account?{' '}
              <Link to="/login" className="register-form__link">Sign in</Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="register-form">
            {/* Role Selector */}
            <div className="register-form__group">
              <label className="register-form__label">I am a</label>
              <div className="register-form__role-selector">
                <button type="button" className={`register-form__role-btn ${role === 'user' ? 'register-form__role-btn--active' : ''}`} onClick={() => setRole('user')}>
                  <User /> User
                </button>
                <button type="button" className={`register-form__role-btn ${role === 'counselor' ? 'register-form__role-btn--active' : ''}`} onClick={() => setRole('counselor')}>
                  <Stethoscope /> Counselor
                </button>
              </div>
            </div>

            <div className="register-form__group">
              <label className="register-form__label">Full Name</label>
              <div className="register-form__input-wrap">
                <span className="register-form__input-icon"><User /></span>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="register-form__input"
                />
              </div>
            </div>

            <div className="register-form__group">
              <label className="register-form__label">Email</label>
              <div className="register-form__input-wrap">
                <span className="register-form__input-icon"><Mail /></span>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="register-form__input"
                />
              </div>
            </div>

            <div className="register-form__group">
              <label className="register-form__label">Password</label>
              <div className="register-form__input-wrap">
                <span className="register-form__input-icon"><Lock /></span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="register-form__input register-form__input--has-toggle"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="register-form__toggle-pwd"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>

              {password && (
                <div className="register-form__rules">
                  {PASSWORD_RULES.map((r, i) => (
                    <div key={i} className="register-form__rule">
                      <div className={`register-form__rule-dot ${r.test(password) ? 'register-form__rule-dot--pass' : ''}`}>
                        {r.test(password) && <Check />}
                      </div>
                      <span className={`register-form__rule-text ${r.test(password) ? 'register-form__rule-text--pass' : ''}`}>
                        {r.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="register-form__group">
              <label className="register-form__label">Confirm Password</label>
              <div className="register-form__input-wrap">
                <span className="register-form__input-icon"><Lock /></span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className={`register-form__input register-form__input--has-toggle ${confirmClass}`}
                />
                {confirmPassword && (
                  <div className="register-form__confirm-status">
                    {passwordsMatch ? <Check /> : <span>No match</span>}
                  </div>
                )}
              </div>
            </div>

            <label className="register-form__terms">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="register-form__checkbox"
              />
              <span className="register-form__terms-text">
                I agree to SafeSpace's{' '}
                <a href="#" className="register-form__terms-link">Terms of Service</a>{' '}
                and{' '}
                <a href="#" className="register-form__terms-link">Privacy Policy</a>
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !agreed || !allRulesPass || !passwordsMatch}
              className="register-form__submit"
            >
              {isLoading ? (
                <div className="register-form__spinner" />
              ) : (
                <>
                  Create Account
                  <ArrowRight />
                </>
              )}
            </button>
          </form>

          <div className="register-form__divider">
            <div className="register-form__divider-line" />
            <div className="register-form__divider-text">
              <span>or sign up with</span>
            </div>
          </div>

          <div className="register-form__social">
            <button className="register-form__social-btn">
              <svg viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Google
            </button>
            <button className="register-form__social-btn">
              <svg fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
              GitHub
            </button>
          </div>
        </div>
      </div>

      {/* ─── Right — Image Panel ─── */}
      <div className="register-image">
        <img
          src="https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=80"
          alt="Serene foggy forest"
          className="register-image__bg"
        />
        <div className="register-image__overlay" />

        <div className="register-image__content">
          <Link to="/" className="register-image__logo">
            <div className="register-image__logo-icon">
              <Heart fill="white" />
            </div>
            <span className="register-image__logo-text">SafeSpace</span>
          </Link>

          <div className="register-image__body">
            <h2 className="register-image__title">
              Begin your journey to better mental health
            </h2>
            <p className="register-image__text">
              Join a community that cares. SafeSpace is designed to support your wellbeing — one step at a time.
            </p>

            <div className="register-image__stats">
              {[
                { val: '2K+', label: 'Active Users' },
                { val: '50+', label: 'Counselors' },
                { val: '4.9', label: 'User Rating' },
              ].map((s, i) => (
                <div key={i} className="register-image__stat-card">
                  <p className="register-image__stat-val">{s.val}</p>
                  <p className="register-image__stat-label">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="register-image__copyright">
            &copy; {new Date().getFullYear()} SafeSpace
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
