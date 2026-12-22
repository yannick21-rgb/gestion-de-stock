import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/supabase';
import { login } from '../services/auth';

const AuthContext = createContext({
  isLoggedIn: false,
  ready: false,
  session: null,
  user: null,
  profile: null,
  role: null,
  isGerant: false,
  username: '',
  signIn: async () => ({ success: false }),
  signOut: async () => {},
  refreshProfile: () => {},
});

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [ready, setReady] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data?.session ?? null);
      } finally {
        if (mounted) setReady(true);
      }
    })();

    // Callback synchrone uniquement (recommandation Supabase pour éviter
    // tout interblocage avec le verrou interne d'authentification).
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    let active = true;
    if (!userId) {
      setProfile(null);
      return () => { active = false; };
    }
    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, role')
        .eq('id', userId)
        .maybeSingle();
      if (!active) return;
      setProfile(error ? null : data || null);
    })();
    return () => { active = false; };
  }, [userId, profileVersion]);

  const refreshProfile = useCallback(() => setProfileVersion((v) => v + 1), []);

  const signIn = useCallback(async (identifier, password) => {
    const result = await login(identifier, password);
    if (!result.success) return result;
    const { data } = await supabase.auth.getSession();
    setSession(data?.session ?? result.session ?? null);
    return { success: true };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({
      isLoggedIn: !!session,
      ready,
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? null,
      isGerant: profile?.role === 'gerant',
      username: profile?.username ?? session?.user?.user_metadata?.username ?? session?.user?.email?.split('@')[0] ?? '',
      signIn,
      signOut,
      refreshProfile,
    }),
    [session, ready, profile, signIn, signOut, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
