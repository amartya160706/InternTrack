import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { clearSessionToken, readSessionToken, SESSION_TOKEN_KEY } from '../../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    const handleUnauthorized = () => {
      if (active) {
        setUser(null);
        setReady(true);
      }
    };
    window.addEventListener('interntrack:unauthorized', handleUnauthorized);
    const token = readSessionToken();
    if (!token) setReady(true);
    else {
      api.get('/auth/me')
        .then(({ data }) => { if (active) setUser(data.user); })
        .catch(() => { clearSessionToken(); if (active) setUser(null); })
        .finally(() => { if (active) setReady(true); });
    }
    return () => {
      active = false;
      window.removeEventListener('interntrack:unauthorized', handleUnauthorized);
    };
  }, []);

  const acceptSession = useCallback((session) => {
    window.sessionStorage.setItem(SESSION_TOKEN_KEY, session.token);
    setUser(session.user);
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    clearSessionToken();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, acceptSession, logout }), [user, ready, acceptSession, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
