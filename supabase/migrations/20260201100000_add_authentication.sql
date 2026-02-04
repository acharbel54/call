/*
  # Authentication and Enhanced Agent Management

  This migration adds:
  - User authentication system
  - Enhanced agent profiles with departments
  - Role-based access control
  - Session management
*/

-- Add authentication fields to agents table
ALTER TABLE agents ADD COLUMN IF NOT EXISTS email text UNIQUE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS password_hash text;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS role text DEFAULT 'agent';
ALTER TABLE agents ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS hire_date date DEFAULT CURRENT_DATE;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS last_login timestamptz;

-- Create sessions table for JWT management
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

-- Create call_notes table for call documentation
CREATE TABLE IF NOT EXISTS call_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id uuid REFERENCES calls(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES agents(id),
  note text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Update existing agents with authentication data
UPDATE agents SET 
  email = CASE extension
    WHEN '101' THEN 'awa.diop@callcenter.sn'
    WHEN '102' THEN 'mamadou.ndiaye@callcenter.sn'
    WHEN '103' THEN 'fatou.fall@callcenter.sn'
    WHEN '104' THEN 'ousmane.seck@callcenter.sn'
    WHEN '105' THEN 'aminata.ba@callcenter.sn'
  END,
  -- Default password: "password123" (will be hashed in application)
  password_hash = '$2b$10$rQZ8kqVZ8qVZ8qVZ8qVZ8O8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qVZ8qV', -- placeholder
  role = CASE extension
    WHEN '101' THEN 'admin'
    ELSE 'agent'
  END,
  department = CASE extension
    WHEN '101' THEN 'Sales'
    WHEN '102' THEN 'Sales'
    WHEN '103' THEN 'Support'
    WHEN '104' THEN 'Support'
    WHEN '105' THEN 'Accounting'
  END,
  phone = CASE extension
    WHEN '101' THEN '+221 77 123 45 67'
    WHEN '102' THEN '+221 78 234 56 78'
    WHEN '103' THEN '+221 76 345 67 89'
    WHEN '104' THEN '+221 77 456 78 90'
    WHEN '105' THEN '+221 78 567 89 01'
  END,
  hire_date = CURRENT_DATE - INTERVAL '1 year' + (RANDOM() * INTERVAL '11 months')
WHERE email IS NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_agents_email ON agents(email);
CREATE INDEX IF NOT EXISTS idx_agents_role ON agents(role);
CREATE INDEX IF NOT EXISTS idx_agents_department ON agents(department);
CREATE INDEX IF NOT EXISTS idx_user_sessions_agent_id ON user_sessions(agent_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_call_notes_call_id ON call_notes(call_id);
CREATE INDEX IF NOT EXISTS idx_call_notes_agent_id ON call_notes(agent_id);

-- Enable RLS on new tables
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE call_notes ENABLE ROW LEVEL SECURITY;

-- Create policies for user_sessions
CREATE POLICY "Users can manage their own sessions"
  ON user_sessions FOR ALL
  TO authenticated
  USING (agent_id = (SELECT id FROM agents WHERE email = current_user_email()));

-- Create policies for call_notes
CREATE POLICY "Agents can read all call notes"
  ON call_notes FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Agents can create notes for their calls"
  ON call_notes FOR INSERT
  TO authenticated
  WITH CHECK (agent_id = (SELECT id FROM agents WHERE email = current_user_email()));

-- Function to get current user email (placeholder for JWT implementation)
CREATE OR REPLACE FUNCTION current_user_email()
RETURNS text AS $$
BEGIN
  -- This will be replaced with actual JWT token parsing
  RETURN current_setting('app.current_user_email', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM user_sessions WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT EXECUTE ON FUNCTION cleanup_expired_sessions() TO authenticated;
GRANT EXECUTE ON FUNCTION current_user_email() TO authenticated;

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

-- Grant access to the view
GRANT SELECT ON agent_dashboard TO authenticated;