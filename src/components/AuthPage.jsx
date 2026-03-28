import React, { useState } from 'react';

export default function AuthPage({ onAuth, onBack }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignUp) {
        await onAuth.signUp(email, password);
        setCheckEmail(true);
      } else {
        await onAuth.signIn(email, password);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    try {
      await onAuth.signInWithGoogle();
    } catch (err) {
      setError(err.message);
    }
  };

  if (checkEmail) {
    return (
      <div className="auth-page">
        <div className="auth-card glass">
          <div className="auth-logo">
            <div className="auth-logo-icon">
              <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
                <path d="M15 2a6.5 6.5 0 0 0-5.27 2.72A5.5 5.5 0 0 0 3 10c0 2.38 1.5 4.42 3.62 5.2C6.22 16.4 6 17.67 6 19v3h12v-3c0-1.33-.22-2.6-.62-3.8A5.5 5.5 0 0 0 21 10a5.5 5.5 0 0 0-3.5-5.13A6.5 6.5 0 0 0 15 2zM11 20v-6h2v6h-2z"/>
              </svg>
            </div>
            <h1 className="auth-title">Check your email</h1>
            <p className="auth-subtitle">We sent a confirmation link to <strong>{email}</strong></p>
          </div>
          <button className="auth-btn secondary" onClick={() => setCheckEmail(false)}>
            Back to login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      {onBack && (
        <button className="auth-back-btn" onClick={onBack}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
          </svg>
          Back
        </button>
      )}
      <div className="auth-card glass">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <svg viewBox="0 0 24 24" fill="currentColor" width="28" height="28">
              <path d="M15 2a6.5 6.5 0 0 0-5.27 2.72A5.5 5.5 0 0 0 3 10c0 2.38 1.5 4.42 3.62 5.2C6.22 16.4 6 17.67 6 19v3h12v-3c0-1.33-.22-2.6-.62-3.8A5.5 5.5 0 0 0 21 10a5.5 5.5 0 0 0-3.5-5.13A6.5 6.5 0 0 0 15 2zM11 20v-6h2v6h-2z"/>
            </svg>
          </div>
          <h1 className="auth-title">DailyStack</h1>
          <p className="auth-subtitle">Stay focused</p>
        </div>

        <button className="auth-btn google" onClick={handleGoogle} type="button">
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            className="auth-input"
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
          <input
            className="auth-input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            minLength={6}
          />
          {error && <div className="auth-error">{error}</div>}
          <button className="auth-btn primary" type="submit" disabled={loading}>
            {loading ? '...' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-toggle">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={() => { setIsSignUp(!isSignUp); setError(''); }}>
            {isSignUp ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </div>
    </div>
  );
}
