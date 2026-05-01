import { create } from 'zustand';
import { Session } from '@supabase/supabase-js';
import { Driver } from '../types';

interface AuthState {
  driver: Driver | null;
  session: Session | null;
  loading: boolean;
  setDriver: (driver: Driver | null) => void;
  setSession: (session: Session | null) => void;
  setLoading: (loading: boolean) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  driver: null,
  session: null,
  loading: false,
  setDriver: (driver) => set({ driver }),
  setSession: (session) => set({ session }),
  setLoading: (loading) => set({ loading }),
  clear: () => set({ driver: null, session: null }),
}));
