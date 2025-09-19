import { useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { supabase, getCurrentUser, createOrGetAdmin } from '../lib/supabase';
import { useToastStore } from '../store/useToastStore';

export const useAuth = () => {
  const { user, admin, loading, setUser, setAdmin, setLoading, clearAuth } = useAuthStore();
  const { addToast } = useToastStore();

  useEffect(() => {
    // Get initial user
    getCurrentUser().then(async (user) => {
      if (user) {
        setUser(user);
        try {
          const { data: adminData, error } = await createOrGetAdmin(user);
          if (error) {
            addToast({
              type: 'error',
              title: 'Failed to load admin profile',
              message: error.message,
            });
          } else {
            setAdmin(adminData);
          }
        } catch (error) {
          console.error('Error loading admin:', error);
        }
      }
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        setUser(session.user);
        try {
          const { data: adminData, error } = await createOrGetAdmin(session.user);
          if (error) {
            addToast({
              type: 'error',
              title: 'Failed to load admin profile',
              message: error.message,
            });
          } else {
            setAdmin(adminData);
          }
        } catch (error) {
          console.error('Error loading admin:', error);
        }
      } else if (event === 'SIGNED_OUT') {
        clearAuth();
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  return {
    user,
    admin,
    loading,
    isAuthenticated: !!user && !!admin,
  };
};