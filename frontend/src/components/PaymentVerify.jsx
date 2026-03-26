import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CheckCircle, XCircle, Loader, RefreshCw } from 'lucide-react';
import './PaymentVerify.css';

export default function PaymentVerify() {
  const { authFetch, API_BASE } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [state, setState] = useState('verifying');
  const [message, setMessage] = useState('Verifying your payment with Khalti...');
  const [retrying, setRetrying] = useState(false);

  const sessionId = localStorage.getItem('khalti_session_id');

  useEffect(() => {
    const pidx = searchParams.get('pidx');
    const payStatus = searchParams.get('status');

    if (!pidx) {
      setState('error');
      setMessage('Invalid callback — missing payment identifier.');
      return;
    }

    if (payStatus === 'User canceled') {
      setState('cancelled');
      setMessage('You cancelled the payment. No charges were made. You can retry anytime from your sessions page.');
      return;
    }

    const verify = async () => {
      try {
        const res = await authFetch(`${API_BASE}/sessions/pay/verify/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pidx, session_id: sessionId }),
        });
        const data = await res.json();

        if (res.ok) {
          setState('success');
          setMessage('Payment successful! Your counselor can start the session once they are ready.');
          localStorage.removeItem('khalti_session_id');
        } else {
          setState('error');
          setMessage(data.error || 'Payment verification failed. You can retry from your sessions page.');
        }
      } catch {
        setState('error');
        setMessage('Network error — could not verify payment. Please check your sessions page.');
      }
    };

    verify();
  }, [searchParams, authFetch, API_BASE, sessionId]);

  const handleRetry = async () => {
    if (!sessionId) {
      navigate('/sessions');
      return;
    }
    setRetrying(true);
    try {
      const res = await authFetch(`${API_BASE}/sessions/${sessionId}/pay/initiate/`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.payment_url) {
        window.location.href = data.payment_url;
        return;
      }
      setMessage(data.error || 'Could not restart payment. Please try from your sessions page.');
    } catch {
      setMessage('Network error — please retry from your sessions page.');
    }
    setRetrying(false);
  };

  const canRetry = (state === 'cancelled' || state === 'error') && sessionId;

  return (
    <div className="pv-page">
      <div className="pv-card">
        {state === 'verifying' && (
          <>
            <Loader className="pv-icon pv-icon--loading" size={56} />
            <h2 className="pv-title">Processing Payment</h2>
          </>
        )}
        {state === 'success' && (
          <>
            <CheckCircle className="pv-icon pv-icon--success" size={56} />
            <h2 className="pv-title">Payment Successful</h2>
          </>
        )}
        {state === 'error' && (
          <>
            <XCircle className="pv-icon pv-icon--error" size={56} />
            <h2 className="pv-title">Payment Failed</h2>
          </>
        )}
        {state === 'cancelled' && (
          <>
            <XCircle className="pv-icon pv-icon--cancelled" size={56} />
            <h2 className="pv-title">Payment Cancelled</h2>
          </>
        )}

        <p className="pv-message">{message}</p>

        <div className="pv-actions">
          {canRetry && (
            <button
              className="pv-btn pv-btn--retry"
              onClick={handleRetry}
              disabled={retrying}
            >
              <RefreshCw size={16} className={retrying ? 'pv-spin' : ''} />
              {retrying ? 'Redirecting to Khalti...' : 'Retry Payment'}
            </button>
          )}
          <button className="pv-btn pv-btn--primary" onClick={() => navigate('/sessions')}>
            Go to My Sessions
          </button>
          <button className="pv-btn pv-btn--secondary" onClick={() => navigate('/')}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
