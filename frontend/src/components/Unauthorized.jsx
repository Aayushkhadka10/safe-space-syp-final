import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ShieldOff } from 'lucide-react';
import './Unauthorized.css';

export default function Unauthorized() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const goHome = () => {
    if (!user) { navigate('/login'); return; }
    const role = (user.role || 'user').toLowerCase();
    if (role === 'counselor') navigate('/counselor/dashboard');
    else if (role === 'admin') navigate('/admin');
    else navigate('/dashboard');
  };

  return (
    <div className="unauth-page">
      <div className="unauth-card">
        <ShieldOff className="unauth-icon" size={56} />
        <h1 className="unauth-title">Access Denied</h1>
        <p className="unauth-message">
          You don't have permission to view this page.
          This area is restricted to a different user role.
        </p>
        <div className="unauth-actions">
          <button className="unauth-btn unauth-btn--primary" onClick={goHome}>
            Go to My Dashboard
          </button>
          <button className="unauth-btn unauth-btn--secondary" onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
