-- =====================================================
-- SUPABASE SETUP SQL
-- Run this in your Supabase SQL Editor
-- =====================================================

-- Create agents table
CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  extension text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'unavailable',
  current_call_id uuid,
  pause_reason text,
  login_time timestamptz,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  email text UNIQUE,
  password_hash text,
  role text DEFAULT 'agent',
  department text,
  phone text,
  hire_date date DEFAULT CURRENT_DATE,
  is_active boolean DEFAULT true,
  last_login timestamptz
);

-- Create calls table
CREATE TABLE IF NOT EXISTS calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id text UNIQUE NOT NULL,
  caller_number text NOT NULL,
  queue text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  agent_id uuid REFERENCES agents(id),
  queue_time integer DEFAULT 0,
  talk_time integer DEFAULT 0,
  wait_start timestamptz DEFAULT now(),
  answered_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Create user_sessions table for JWT management
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now(),
  last_used timestamptz DEFAULT now(),
  ip_address text,
  user_agent text
);

-- Create call_notes table
CREATE TABLE IF NOT EXISTS call_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid REFERENCES calls(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES agents(id),
  note text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create queue_stats table
CREATE TABLE IF NOT EXISTS queue_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  queue text NOT NULL,
  calls_received integer DEFAULT 0,
  calls_answered integer DEFAULT 0,
  calls_abandoned integer DEFAULT 0,
  avg_wait_time integer DEFAULT 0,
  avg_talk_time integer DEFAULT 0,
  timestamp timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_extension ON agents(extension);
CREATE INDEX IF NOT EXISTS idx_agents_email ON agents(email);
CREATE INDEX IF NOT EXISTS idx_agents_role ON agents(role);
CREATE INDEX IF NOT EXISTS idx_agents_department ON agents(department);
CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status);
CREATE INDEX IF NOT EXISTS idx_calls_queue ON calls(queue);
CREATE INDEX IF NOT EXISTS idx_calls_agent_id ON calls(agent_id);
CREATE INDEX IF NOT EXISTS idx_calls_call_id ON calls(call_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_agent_id ON user_sessions(agent_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_call_notes_call_id ON call_notes(call_id);
CREATE INDEX IF NOT EXISTS idx_call_notes_agent_id ON call_notes(agent_id);
CREATE INDEX IF NOT EXISTS idx_queue_stats_queue ON queue_stats(queue);
CREATE INDEX IF NOT EXISTS idx_queue_stats_timestamp ON queue_stats(timestamp);

-- Insert Senegalese agents with hashed passwords
-- Password for all agents: password123
-- Hash: $2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV (placeholder - will be updated by server)

INSERT INTO agents (name, extension, email, password_hash, role, department, phone, status, hire_date) VALUES
  ('Awa Diop', '101', 'awa.diop@callcenter.sn', '$2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', 'admin', 'Sales', '+221 77 123 45 67', 'available', CURRENT_DATE - INTERVAL '3 years'),
  ('Mamadou Ndiaye', '102', 'mamadou.ndiaye@callcenter.sn', '$2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', 'agent', 'Sales', '+221 78 234 56 78', 'available', CURRENT_DATE - INTERVAL '2 years'),
  ('Fatou Fall', '103', 'fatou.fall@callcenter.sn', '$2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', 'agent', 'Support', '+221 76 345 67 89', 'available', CURRENT_DATE - INTERVAL '1 year'),
  ('Ousmane Seck', '104', 'ousmane.seck@callcenter.sn', '$2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', 'agent', 'Support', '+221 77 456 78 90', 'paused', CURRENT_DATE - INTERVAL '6 months'),
  ('Aminata Ba', '105', 'aminata.ba@callcenter.sn', '$2b$12$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', 'agent', 'Accounting', '+221 78 567 89 01', 'available', CURRENT_DATE - INTERVAL '8 months')
ON CONFLICT (extension) DO NOTHING;

-- Insert sample historical calls with Senegalese phone numbers
INSERT INTO calls (call_id, caller_number, queue, status, agent_id, queue_time, talk_time, wait_start, answered_at, ended_at) VALUES
  ('DEMO-001', '+221 77 123 45 67', 'Sales', 'completed', (SELECT id FROM agents WHERE extension = '101'), 15, 180, now() - INTERVAL '2 hours', now() - INTERVAL '2 hours' + INTERVAL '15 seconds', now() - INTERVAL '2 hours' + INTERVAL '195 seconds'),
  ('DEMO-002', '+221 76 234 56 78', 'Support', 'completed', (SELECT id FROM agents WHERE extension = '103'), 8, 240, now() - INTERVAL '1.5 hours', now() - INTERVAL '1.5 hours' + INTERVAL '8 seconds', now() - INTERVAL '1.5 hours' + INTERVAL '248 seconds'),
  ('DEMO-003', '+221 78 345 67 89', 'Sales', 'completed', (SELECT id FROM agents WHERE extension = '101'), 22, 156, now() - INTERVAL '1 hour', now() - INTERVAL '1 hour' + INTERVAL '22 seconds', now() - INTERVAL '1 hour' + INTERVAL '178 seconds'),
  ('DEMO-004', '+221 77 456 78 90', 'Accounting', 'completed', (SELECT id FROM agents WHERE extension = '105'), 5, 320, now() - INTERVAL '45 minutes', now() - INTERVAL '45 minutes' + INTERVAL '5 seconds', now() - INTERVAL '45 minutes' + INTERVAL '325 seconds'),
  ('DEMO-005', '+221 76 567 89 01', 'Support', 'completed', (SELECT id FROM agents WHERE extension = '103'), 12, 198, now() - INTERVAL '30 minutes', now() - INTERVAL '30 minutes' + INTERVAL '12 seconds', now() - INTERVAL '30 minutes' + INTERVAL '210 seconds')
ON CONFLICT (call_id) DO NOTHING;

-- Insert queue statistics
INSERT INTO queue_stats (queue, calls_received, calls_answered, calls_abandoned, avg_wait_time, avg_talk_time, timestamp) VALUES
  ('Sales', 4, 3, 1, 18, 172, now() - INTERVAL '1 hour'),
  ('Support', 3, 2, 1, 19, 219, now() - INTERVAL '1 hour'),
  ('Accounting', 1, 1, 0, 5, 320, now() - INTERVAL '1 hour')
ON CONFLICT DO NOTHING;

-- Create a function to generate realistic Senegalese phone numbers
CREATE OR REPLACE FUNCTION generate_senegal_phone_number()
RETURNS text AS $$
BEGIN
  -- Generate Senegalese mobile numbers (+221 7X XXX XX XX)
  RETURN '+221 7' || (FLOOR(RANDOM() * 9) + 0)::text || ' ' || 
         LPAD((FLOOR(RANDOM() * 900) + 100)::text, 3, '0') || ' ' ||
         LPAD((FLOOR(RANDOM() * 90) + 10)::text, 2, '0') || ' ' ||
         LPAD((FLOOR(RANDOM() * 90) + 10)::text, 2, '0');
END;
$$ LANGUAGE plpgsql;

-- Create a function to reset demo data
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
  DELETE FROM queue_stats WHERE timestamp > now() - INTERVAL '2 hours';
END;
$$ LANGUAGE plpgsql;

-- Function to clean expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Create a view for agent dashboard data
CREATE OR REPLACE VIEW agent_dashboard AS
SELECT 
  a.id,
  a.name,
  a.extension,
  a.email,
  a.status,
  a.department,
  a.phone,
  a.hire_date,
  a.last_login,
  COUNT(c.id) FILTER (WHERE c.status = 'active') as active_calls,
  COUNT(c.id) FILTER (WHERE c.status = 'completed' AND DATE(c.created_at) = CURRENT_DATE) as calls_today,
  AVG(c.talk_time) FILTER (WHERE c.status = 'completed' AND DATE(c.created_at) = CURRENT_DATE) as avg_talk_time_today
FROM agents a
LEFT JOIN calls c ON a.id = c.agent_id
WHERE a.is_active = true
GROUP BY a.id, a.name, a.extension, a.email, a.status, a.department, a.phone, a.hire_date, a.last_login;

-- Enable Row Level Security (optional - for production)
-- ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE call_notes ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE queue_stats ENABLE ROW LEVEL SECURITY;

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
-- GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================
-- 
-- After running this SQL:
-- 1. The server will automatically hash the passwords properly
-- 2. You can login with:
--    Admin: awa.diop@callcenter.sn / password123
--    Agent: mamadou.ndiaye@callcenter.sn / password123
-- 3. Visit http://localhost:5173 to test the login
-- =====================================================