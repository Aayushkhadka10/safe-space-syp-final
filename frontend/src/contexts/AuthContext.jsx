import React, { createContext, useContext, useState, useEffect } from 'react';

const API_BASE = 'http://127.0.0.1:8000/api';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('safespace_user');
    return stored ? JSON.parse(stored) : null;
  });

  const [tokens, setTokens] = useState(() => {
    const stored = localStorage.getItem('safespace_tokens');
    return stored ? JSON.parse(stored) : null;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem('safespace_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('safespace_user');
    }
  }, [user]);

  useEffect(() => {
    if (tokens) {
      localStorage.setItem('safespace_tokens', JSON.stringify(tokens));
    } else {
      localStorage.removeItem('safespace_tokens');
    }
  }, [tokens]);

  const login = (userData, tokenData) => {
    setUser(userData);
    if (tokenData) setTokens(tokenData);
  };

  const logout = () => {
    setUser(null);
    setTokens(null);
    localStorage.removeItem('safespace_user');
    localStorage.removeItem('safespace_tokens');
  };

  const getAccessToken = () => tokens?.access || null;

  const readStoredTokens = () => {
    try {
      const raw = localStorage.getItem('safespace_tokens');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const persistTokens = (next) => {
    setTokens(next);
    if (next) {
      localStorage.setItem('safespace_tokens', JSON.stringify(next));
    } else {
      localStorage.removeItem('safespace_tokens');
    }
  };

  const refreshAccessToken = async () => {
    const current = readStoredTokens() || tokens;
    const refresh = current?.refresh;
    if (!refresh) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/token/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.access) return null;
      const next = { ...current, access: data.access };
      persistTokens(next);
      return data.access;
    } catch {
      return null;
    }
  };

  const authFetch = async (url, options = {}) => {
    const runWithToken = (accessToken) => {
      const headers = { ...(options.headers || {}) };
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      return fetch(url, { ...options, headers });
    };

    const initialTokens = readStoredTokens() || tokens;
    let res = await runWithToken(initialTokens?.access || null);

    if (res.status !== 401) return res;

    // Access token likely expired/invalid. Try one refresh then retry once.
    const nextAccess = await refreshAccessToken();
    if (!nextAccess) {
      logout();
      return res;
    }
    res = await runWithToken(nextAccess);
    if (res.status === 401) logout();
    return res;
  };

  return (
    <AuthContext.Provider value={{ user, tokens, login, logout, getAccessToken, authFetch, API_BASE }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
