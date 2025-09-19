import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Admin {
  id: string;
  auth_id: string;
  email: string;
  full_name?: string;
  created_at: string;
  updated_at: string;
}

export interface Hall {
  id: string;
  name: string;
  capacity: number;
  facilities: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface HallTimeSlot {
  id: string;
  hall_id: string;
  start_time: string;
  end_time: string;
  label?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  hall?: Hall;
}

export interface Event {
  id: string;
  title: string;
  description?: string;
  organiser_name?: string;
  event_date: string;
  start_ts: string;
  end_ts: string;
  hall_id?: string;
  time_slot_id?: string;
  status: 'scheduled' | 'cancelled' | 'completed';
  created_at: string;
  updated_at: string;
  hall?: Hall;
  time_slot?: HallTimeSlot;
}

export interface BookingRequest {
  id: string;
  requester_name?: string;
  requester_email?: string;
  organisation?: string;
  event_title: string;
  requested_date: string;
  requested_start_time?: string;
  requested_end_time?: string;
  status: 'pending' | 'approved' | 'rejected';
  assigned_event_id?: string;
  assigned_hall_id?: string;
  notes?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  assigned_event?: Event;
  assigned_hall?: Hall;
}

export interface AuditLog {
  id: string;
  admin_id?: string;
  action: string;
  table_name?: string;
  record_id?: string;
  old_values?: any;
  new_values?: any;
  metadata?: any;
  created_at: string;
  admin?: Admin;
}

// Auth functions
export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

// Admin functions
export const createOrGetAdmin = async (authUser: any) => {
  // First check if admin exists
  let { data: admin, error } = await supabase
    .from('admins')
    .select('*')
    .eq('auth_id', authUser.id)
    .single();

  if (error && error.code === 'PGRST116') {
    // Admin doesn't exist, create one
    const { data: newAdmin, error: createError } = await supabase
      .from('admins')
      .insert([
        {
          auth_id: authUser.id,
          email: authUser.email,
          full_name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0],
        }
      ])
      .select()
      .single();

    return { data: newAdmin, error: createError };
  }

  return { data: admin, error };
};

// Conflict checking
export const checkHallConflict = async (
  hallId: string,
  startTs: string,
  endTs: string,
  excludeEventId?: string
) => {
  const { data, error } = await supabase.rpc('check_hall_conflict', {
    hall_id_param: hallId,
    start_ts_param: startTs,
    end_ts_param: endTs,
    exclude_event_id: excludeEventId || null,
  });

  return { hasConflict: data, error };
};