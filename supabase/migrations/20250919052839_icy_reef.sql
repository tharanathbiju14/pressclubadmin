/*
  # Initial schema for Press Club Event Registration Admin Panel

  1. New Tables
    - `admins` - Admin user records linked to Supabase auth
    - `halls` - Conference halls with capacity and facilities
    - `hall_time_slots` - Available time slots for each hall
    - `events` - Scheduled events with hall assignments
    - `booking_requests` - External booking requests for approval
    - `audit_logs` - Comprehensive action logging

  2. Security
    - Enable RLS on all tables
    - Add policies for admin-only access
    - Create conflict-checking function for hall/slot assignments

  3. Functions
    - Hall/time slot conflict checking
    - Automatic audit log triggers
*/

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Admins table
CREATE TABLE IF NOT EXISTS public.admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Halls table
CREATE TABLE IF NOT EXISTS public.halls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  capacity int DEFAULT 0,
  facilities jsonb DEFAULT '[]',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Hall time slots table
CREATE TABLE IF NOT EXISTS public.hall_time_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hall_id uuid REFERENCES public.halls(id) ON DELETE CASCADE,
  start_time time NOT NULL,
  end_time time NOT NULL,
  label text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Events table
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  organiser_name text,
  event_date date NOT NULL,
  start_ts timestamptz NOT NULL,
  end_ts timestamptz NOT NULL,
  hall_id uuid REFERENCES public.halls(id),
  time_slot_id uuid REFERENCES public.hall_time_slots(id),
  status text DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled', 'completed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Booking requests table
CREATE TABLE IF NOT EXISTS public.booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_name text,
  requester_email text,
  organisation text,
  event_title text NOT NULL,
  requested_date date NOT NULL,
  requested_start_time time,
  requested_end_time time,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  assigned_event_id uuid REFERENCES public.events(id),
  assigned_hall_id uuid REFERENCES public.halls(id),
  notes text,
  rejection_reason text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Audit logs table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES public.admins(id),
  action text NOT NULL,
  table_name text,
  record_id uuid,
  old_values jsonb,
  new_values jsonb,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hall_time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admins table
CREATE POLICY "Admins can read own data"
  ON public.admins FOR SELECT
  TO authenticated
  USING (auth.uid() = auth_id);

CREATE POLICY "Admins can update own data"
  ON public.admins FOR UPDATE
  TO authenticated
  USING (auth.uid() = auth_id);

-- RLS Policies for operational tables (admin access only)
CREATE POLICY "Admin full access to halls"
  ON public.halls FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admins WHERE auth_id = auth.uid()));

CREATE POLICY "Admin full access to hall_time_slots"
  ON public.hall_time_slots FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admins WHERE auth_id = auth.uid()));

CREATE POLICY "Admin full access to events"
  ON public.events FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admins WHERE auth_id = auth.uid()));

CREATE POLICY "Admin full access to booking_requests"
  ON public.booking_requests FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admins WHERE auth_id = auth.uid()));

CREATE POLICY "Admin full access to audit_logs"
  ON public.audit_logs FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.admins WHERE auth_id = auth.uid()));

-- Function to check hall/time slot conflicts
CREATE OR REPLACE FUNCTION check_hall_conflict(
  hall_id_param uuid,
  start_ts_param timestamptz,
  end_ts_param timestamptz,
  exclude_event_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.events 
    WHERE hall_id = hall_id_param
      AND status != 'cancelled'
      AND (exclude_event_id IS NULL OR id != exclude_event_id)
      AND tstzrange(start_ts, end_ts) && tstzrange(start_ts_param, end_ts_param)
  );
END;
$$;

-- Function to log admin actions automatically
CREATE OR REPLACE FUNCTION log_admin_action()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  admin_record public.admins%ROWTYPE;
BEGIN
  -- Get admin record
  SELECT * INTO admin_record 
  FROM public.admins 
  WHERE auth_id = auth.uid() 
  LIMIT 1;

  -- Insert audit log
  INSERT INTO public.audit_logs (
    admin_id,
    action,
    table_name,
    record_id,
    old_values,
    new_values,
    metadata
  ) VALUES (
    admin_record.id,
    CASE 
      WHEN TG_OP = 'INSERT' THEN 'CREATE'
      WHEN TG_OP = 'UPDATE' THEN 'UPDATE'
      WHEN TG_OP = 'DELETE' THEN 'DELETE'
    END,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN to_jsonb(NEW) ELSE NULL END,
    jsonb_build_object('timestamp', now(), 'operation', TG_OP)
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create triggers for audit logging
CREATE TRIGGER audit_halls_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.halls
  FOR EACH ROW EXECUTE FUNCTION log_admin_action();

CREATE TRIGGER audit_events_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.events
  FOR EACH ROW EXECUTE FUNCTION log_admin_action();

CREATE TRIGGER audit_booking_requests_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.booking_requests
  FOR EACH ROW EXECUTE FUNCTION log_admin_action();

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_events_hall_date ON public.events(hall_id, event_date);
CREATE INDEX IF NOT EXISTS idx_booking_requests_status ON public.booking_requests(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_admin_created ON public.audit_logs(admin_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_halls_active ON public.halls(is_active);