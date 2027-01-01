import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, getSupabaseConfig } from '../services/supabaseClient';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  isSupabaseConfigured: boolean;
  isLocalOnlyMode: boolean;
  loading: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message?: string }>;
  signOut: () => Promise<void>;
  enterLocalMode: () => void;
  refreshClient: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_MODE_KEY = 'mk2027_local_workspace_mode';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isSupabaseConfigured, setIsSupabaseConfigured] = useState<boolean>(() => Boolean(getSupabaseConfig()));
  const [isLocalOnlyMode, setIsLocalOnlyMode] = useState<boolean>(() => {
    // Default to local-first workspace immediately unless Supabase is configured and user signed out intentionally
    const saved = localStorage.getItem(LOCAL_MODE_KEY);
    return saved !== 'false';
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [clientRevision, setClientRevision] = useState(0);

  useEffect(() => {
    const cfg = getSupabaseConfig();
    setIsSupabaseConfigured(Boolean(cfg));
    const supabase = getSupabaseClient();

    if (!supabase) {
      setSession(null);
      setUser(null);
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        setIsLocalOnlyMode(false);
        localStorage.setItem(LOCAL_MODE_KEY, 'false');
      }
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        setIsLocalOnlyMode(false);
        localStorage.setItem(LOCAL_MODE_KEY, 'false');
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [clientRevision]);

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase is not configured yet.');
      return false;
    }
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
      return false;
    }
    setSession(data.session);
    setUser(data.user);
    setIsLocalOnlyMode(false);
    localStorage.setItem(LOCAL_MODE_KEY, 'false');
    return true;
  };

  const signUpWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; message?: string }> => {
    setAuthError(null);
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthError('Supabase is not configured yet.');
      return { ok: false, message: 'Supabase is not configured.' };
    }
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setAuthError(error.message);
      return { ok: false, message: error.message };
    }
    if (data.session) {
      setSession(data.session);
      setUser(data.user);
      setIsLocalOnlyMode(false);
      localStorage.setItem(LOCAL_MODE_KEY, 'false');
    }
    return {
      ok: true,
      message: data.session
        ? 'Account created and signed in.'
        : 'Account created. Please check your email to confirm before signing in.',
    };
  };

  const signOut = async () => {
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setIsLocalOnlyMode(false);
    localStorage.setItem(LOCAL_MODE_KEY, 'false');
  };

  const enterLocalMode = () => {
    setIsLocalOnlyMode(true);
    localStorage.setItem(LOCAL_MODE_KEY, 'true');
  };

  const refreshClient = () => {
    setClientRevision((r) => r + 1);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isSupabaseConfigured,
        isLocalOnlyMode,
        loading,
        authError,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        enterLocalMode,
        refreshClient,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
