import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import { Admin } from '../lib/supabase';

interface AuthState {
  user: User | null;
  admin: Admin | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setAdmin: (admin: Admin | null) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  admin: null,
  loading: true,
  setUser: (user) => set({ user }),
  setAdmin: (admin) => set({ admin }),
  setLoading: (loading) => set({ loading }),
  clearAuth: () => set({ user: null, admin: null, loading: false }),
}));