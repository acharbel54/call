/*
  # Demo Data for Call Center Dashboard

  This migration adds comprehensive test data for demo purposes:
  - 5 agents with different statuses
  - 3 queues (Sales, Support, Accounting)
  - Sample historical calls
  - Queue statistics
*/

-- Clear existing demo data
DELETE FROM queue_stats WHERE queue IN ('Sales', 'Support', 'Accounting');
DELETE FROM calls WHERE call_id LIKE 'DEMO-%';

-- Clear existing agents and insert Senegalese agents
DELETE FROM agents;

INSERT INTO agents (name, extension, status, login_time) VALUES
  ('Awa Diop', '101', 'available', now() - interval '3 hours'),
  ('Mamadou Ndiaye', '102', 'available', now() - interval '2.5 hours'),
  ('Fatou Fall', '103', 'available', now() - interval '4 hours'),
  ('Ousmane Seck', '104', 'paused', now() - interval '1 hour'),
  ('Aminata Ba', '105', 'available', now() - interval '2 hours');

-- Insert sample historical calls for demo with Senegalese phone numbers
INSERT INTO calls (call_id, caller_number, queue, status, agent_id, queue_time, talk_time, wait_start, answered_at, ended_at) VALUES
  -- Completed calls from today
  ('DEMO-001', '+221 77 123 45 67', 'Sales', 'completed', (SELECT id FROM agents WHERE extension = '101'), 15, 180, now() - interval '2 hours', now() - interval '2 hours' + interval '15 seconds', now() - interval '2 hours' + interval '195 seconds'),
  ('DEMO-002', '+221 76 234 56 78', 'Support', 'completed', (SELECT id FROM agents WHERE extension = '103'), 8, 240, now() - interval '1.5 hours', now() - interval '1.5 hours' + interval '8 seconds', now() - interval '1.5 hours' + interval '248 seconds'),
  ('DEMO-003', '+221 78 345 67 89', 'Sales', 'completed', (SELECT id FROM agents WHERE extension = '101'), 22, 156, now() - interval '1 hour', now() - interval '1 hour' + interval '22 seconds', now() - interval '1 hour' + interval '178 seconds'),
  ('DEMO-004', '+221 77 456 78 90', 'Accounting', 'completed', (SELECT id FROM agents WHERE extension = '105'), 5, 320, now() - interval '45 minutes', now() - interval '45 minutes' + interval '5 seconds', now() - interval '45 minutes' + interval '325 seconds'),
  ('DEMO-005', '+221 76 567 89 01', 'Support', 'completed', (SELECT id FROM agents WHERE extension = '103'), 12, 198, now() - interval '30 minutes', now() - interval '30 minutes' + interval '12 seconds', now() - interval '30 minutes' + interval '210 seconds'),
  
  -- Abandoned calls
  ('DEMO-006', '+221 78 678 90 12', 'Sales', 'abandoned', NULL, 45, 0, now() - interval '25 minutes', NULL, now() - interval '25 minutes' + interval '45 seconds'),
  ('DEMO-007', '+221 77 789 01 23', 'Support', 'abandoned', NULL, 38, 0, now() - interval '20 minutes', NULL, now() - interval '20 minutes' + interval '38 seconds'),
  
  -- Current active call
  ('DEMO-008', '+221 76 890 12 34', 'Sales', 'active', (SELECT id FROM agents WHERE extension = '102'), 8, 0, now() - interval '5 minutes', now() - interval '5 minutes' + interval '8 seconds', NULL);

-- Update agent with current call
UPDATE agents SET 
  current_call_id = (SELECT id FROM calls WHERE call_id = 'DEMO-008'),
  status = 'busy',
  updated_at = now()
WHERE extension = '102';

-- Insert queue statistics for today
INSERT INTO queue_stats (queue, calls_received, calls_answered, calls_abandoned, avg_wait_time, avg_talk_time, timestamp) VALUES
  ('Sales', 4, 3, 1, 18, 172, now() - interval '1 hour'),
  ('Support', 3, 2, 1, 19, 219, now() - interval '1 hour'),
  ('Accounting', 1, 1, 0, 5, 320, now() - interval '1 hour');

-- Create a function to generate realistic phone numbers
CREATE OR REPLACE FUNCTION generate_phone_number()
RETURNS text AS $$
BEGIN
  RETURN '555-' || LPAD((FLOOR(RANDOM() * 9000) + 1000)::text, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Create a function to reset demo data (useful for presentations)
CREATE OR REPLACE FUNCTION reset_demo_data()
RETURNS void AS $$
BEGIN
  -- Clear simulation calls
  DELETE FROM calls WHERE call_id LIKE 'SIM-%';
  
  -- Reset agent statuses
  UPDATE agents SET 
    status = CASE 
      WHEN extension IN ('101', '103', '105') THEN 'available'
      WHEN extension = '102' THEN 'available'
      WHEN extension = '104' THEN 'paused'
      ELSE 'available'
    END,
    current_call_id = NULL,
    updated_at = now()
  WHERE extension IN ('101', '102', '103', '104', '105');
  
  -- Keep only demo historical data
  DELETE FROM calls WHERE call_id NOT LIKE 'DEMO-%';
  
  -- Reset queue stats
  DELETE FROM queue_stats WHERE timestamp > now() - interval '2 hours';
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION reset_demo_data() TO authenticated;
GRANT EXECUTE ON FUNCTION generate_phone_number() TO authenticated;

-- Create a function to generate realistic Senegalese phone numbers
CREATE OR REPLACE FUNCTION generate_senegal_phone_number()
RETURNS text AS $
BEGIN
  -- Generate Senegalese mobile numbers (+221 7X XXX XX XX)
  RETURN '+221 7' || (FLOOR(RANDOM() * 9) + 0)::text || ' ' || 
         LPAD((FLOOR(RANDOM() * 900) + 100)::text, 3, '0') || ' ' ||
         LPAD((FLOOR(RANDOM() * 90) + 10)::text, 2, '0') || ' ' ||
         LPAD((FLOOR(RANDOM() * 90) + 10)::text, 2, '0');
END;
$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION generate_senegal_phone_number() TO authenticated;