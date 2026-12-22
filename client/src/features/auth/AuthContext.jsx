import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { clearSessionToken, readSessionToken, SESSION_TOKEN_KEY } from '../../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(() => !readSessionToken());
  // True after the person chose "Log out", as opposed to a session that expired or never existed.
  const [signedOut, setSignedOut] = useState(false);

  useEffect(() => {
    let active = true;
    const handleUnauthorized = () => {
      if (active) {
        setUser(null);
        setReady(true);
      }
    };
    // The Back button can restore a whole page from the browser's memory, including an old signed-in state.
    const handlePageShow = (event) => {
      if (event.persisted && !readSessionToken()) handleUnauthorized();
    };
    window.addEventListener('interntrack:unauthorized', handleUnauthorized);
    window.addEventListener('pageshow', handlePageShow);
    if (readSessionToken()) {
      api.get('/auth/me')
        .then(({ data }) => { if (active) setUser(data.user); })
        .catch(() => { clearSessionToken(); if (active) setUser(null); })
        .finally(() => { if (active) setReady(true); });
    }
    return () => {
      active = false;
      window.removeEventListener('interntrack:unauthorized', handleUnauthorized);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  const acceptSession = useCallback((session) => {
    window.sessionStorage.setItem(SESSION_TOKEN_KEY, session.token);
    setSignedOut(false);
    setUser(session.user);
    setReady(true);
  }, []);

  /** The only way to log out. ProtectedRoute reacts to the missing user and shows the sign-in page. */
  const logout = useCallback(() => {
    clearSessionToken();
    setSignedOut(true);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, signedOut, acceptSession, logout }), [user, ready, signedOut, acceptSession, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
