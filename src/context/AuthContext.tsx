import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { fetchProfile } from '../services/database';

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: any | null;
  isLoading: boolean;
  isOnboarded: boolean;
}

interface AuthContextType extends AuthState {
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  setOnboarded: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  isLoading: true,
  isOnboarded: false,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => {},
  refreshProfile: async () => {},
  setOnboarded: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    isLoading: true,
    isOnboarded: false,
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        loadProfile(session.user.id, session);
      } else {
        setState((s) => ({ ...s, isLoading: false }));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          loadProfile(session.user.id, session);
        } else {
          setState({
            user: null,
            session: null,
            profile: null,
            isLoading: false,
            isOnboarded: false,
          });
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  async function loadProfile(userId: string, session: Session) {
    try {
      const profile = await fetchProfile(userId);
      setState({
        user: session.user,
        session,
        profile,
        isLoading: false,
        isOnboarded: profile?.onboarding_complete ?? false,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Failed to load profile', error);
      setState({
        user: session.user,
        session,
        profile: null,
        isLoading: false,
        isOnboarded: false,
      });
    }
  }

  const signUp = async (email: string, password: string, displayName?: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName || email.split('@')[0] },
      },
    });
    return { error: error?.message ?? null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (state.user) {
      try {
        const profile = await fetchProfile(state.user.id);
        setState((s) => ({
          ...s,
          profile,
          isOnboarded: profile?.onboarding_complete ?? false,
        }));
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Failed to refresh profile', error);
      }
    }
  };

  const setOnboarded = () => {
    setState((s) => ({ ...s, isOnboarded: true }));
  };

  return (
    <AuthContext.Provider
      value={{ ...state, signUp, signIn, signOut, refreshProfile, setOnboarded }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
