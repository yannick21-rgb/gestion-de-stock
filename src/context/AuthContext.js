import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearSession, isSessionActive, setSessionActive, setupAdminAccount } from '../services/auth';

const AuthContext = createContext({ isLoggedIn: false, ready: false, signIn: async () => {}, signOut: async () => {} });

export const AuthProvider = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await setupAdminAccount();
        const active = await isSessionActive();
        if (mounted) setIsLoggedIn(active);
      } finally {
        if (mounted) setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const signIn = useCallback(async () => {
    await setSessionActive();
    setIsLoggedIn(true);
  }, []);

  const signOut = useCallback(async () => {
    await clearSession();
    setIsLoggedIn(false);
  }, []);

  const value = useMemo(() => ({ isLoggedIn, ready, signIn, signOut }), [isLoggedIn, ready, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
