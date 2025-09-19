/*
  # Seed data for Press Club Event Registration Admin Panel

  This script creates:
  1. Sample admin user
  2. Sample halls with time slots
  3. Sample booking requests and events
  4. Sample audit logs
*/

-- Insert sample halls
INSERT INTO public.halls (name, capacity, facilities, is_active) VALUES
('Main Conference Hall', 200, '["projector", "sound_system", "air_conditioning", "wifi"]', true),
('Meeting Room A', 50, '["whiteboard", "tv_screen", "wifi"]', true),
('Meeting Room B', 30, '["whiteboard", "wifi"]', true),
('Auditorium', 300, '["projector", "sound_system", "stage", "recording_equipment", "air_conditioning", "wifi"]', true);

-- Insert sample time slots for each hall
DO $$
DECLARE
  hall_record RECORD;
BEGIN
  FOR hall_record IN SELECT id FROM public.halls LOOP
    -- Morning slots
    INSERT INTO public.hall_time_slots (hall_id, start_time, end_time, label, is_active) VALUES
    (hall_record.id, '09:00:00', '12:00:00', 'Morning Session', true),
    (hall_record.id, '14:00:00', '17:00:00', 'Afternoon Session', true),
    (hall_record.id, '18:00:00', '21:00:00', 'Evening Session', true);
  END FOR;
END $$;

-- Insert sample booking requests
INSERT INTO public.booking_requests (
  requester_name, 
  requester_email, 
  organisation, 
  event_title, 
  requested_date, 
  requested_start_time, 
  requested_end_time, 
  status, 
  notes
) VALUES
('John Smith', 'john.smith@example.com', 'Tech Innovators Club', 'Annual Tech Conference 2025', '2025-03-15', '09:00:00', '17:00:00', 'pending', 'Need full day access with catering arrangements'),
('Sarah Johnson', 'sarah.j@nonprofit.org', 'Local Nonprofit Alliance', 'Community Outreach Meeting', '2025-03-20', '14:00:00', '16:00:00', 'pending', 'Expecting about 40 attendees'),
('Michael Brown', 'mbrown@corp.com', 'Corporate Solutions Inc', 'Product Launch Event', '2025-03-25', '18:00:00', '20:00:00', 'approved', 'VIP event with media coverage'),
('Lisa Wilson', 'lisa@startup.io', 'Innovation Startup Hub', 'Networking Mixer', '2025-04-01', '18:00:00', '21:00:00', 'rejected', 'Event conflicts with existing booking'),
('David Lee', 'david.lee@edu.org', 'Educational Foundation', 'Workshop Series', '2025-04-10', '09:00:00', '12:00:00', 'pending', 'Educational workshop for teachers');

-- Insert sample events (for approved bookings and regular events)
DO $$
DECLARE
  main_hall_id uuid;
  meeting_room_a_id uuid;
  auditorium_id uuid;
  morning_slot_id uuid;
  afternoon_slot_id uuid;
  evening_slot_id uuid;
BEGIN
  -- Get hall IDs
  SELECT id INTO main_hall_id FROM public.halls WHERE name = 'Main Conference Hall' LIMIT 1;
  SELECT id INTO meeting_room_a_id FROM public.halls WHERE name = 'Meeting Room A' LIMIT 1;
  SELECT id INTO auditorium_id FROM public.halls WHERE name = 'Auditorium' LIMIT 1;
  
  -- Get time slot IDs for main hall
  SELECT id INTO morning_slot_id FROM public.hall_time_slots WHERE hall_id = main_hall_id AND label = 'Morning Session' LIMIT 1;
  SELECT id INTO afternoon_slot_id FROM public.hall_time_slots WHERE hall_id = main_hall_id AND label = 'Afternoon Session' LIMIT 1;
  SELECT id INTO evening_slot_id FROM public.hall_time_slots WHERE hall_id = main_hall_id AND label = 'Evening Session' LIMIT 1;

  -- Insert sample events
  INSERT INTO public.events (
    title, 
    description, 
    organiser_name, 
    event_date, 
    start_ts, 
    end_ts, 
    hall_id, 
    time_slot_id, 
    status
  ) VALUES
  ('Weekly Press Conference', 'Regular weekly press conference for local media', 'Press Club Admin', '2025-02-15', '2025-02-15 14:00:00+00', '2025-02-15 16:00:00+00', main_hall_id, afternoon_slot_id, 'completed'),
  ('Member Orientation', 'New member orientation and welcome session', 'Press Club Admin', '2025-02-22', '2025-02-22 09:00:00+00', '2025-02-22 11:00:00+00', meeting_room_a_id, morning_slot_id, 'completed'),
  ('Annual Awards Ceremony', 'Press Club annual journalism awards ceremony', 'Press Club Admin', '2025-03-01', '2025-03-01 18:00:00+00', '2025-03-01 21:00:00+00', auditorium_id, evening_slot_id, 'scheduled'),
  ('Product Launch Event', 'Corporate Solutions Inc product launch', 'Michael Brown', '2025-03-25', '2025-03-25 18:00:00+00', '2025-03-25 20:00:00+00', main_hall_id, evening_slot_id, 'scheduled');
END $$;

-- Update approved booking request with assigned event
UPDATE public.booking_requests 
SET assigned_event_id = (
  SELECT id FROM public.events 
  WHERE title = 'Product Launch Event' 
  LIMIT 1
),
assigned_hall_id = (
  SELECT hall_id FROM public.events 
  WHERE title = 'Product Launch Event' 
  LIMIT 1
)
WHERE requester_name = 'Michael Brown';

-- Note: The admin user will be created when the first admin signs up through the application
-- The application will automatically create an admin record linked to the Supabase auth user