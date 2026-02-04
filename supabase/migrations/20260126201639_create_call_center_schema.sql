/*
  # Call Center Database Schema

  ## Overview
  This migration creates the database schema for an Asterisk call center dashboard.
  It tracks calls, agents, queues, and provides real-time metrics.

  ## New Tables

  ### 1. `agents`
  Stores agent information and their current status
  - `id` (uuid, primary key)
  - `name` (text) - Agent display name
  - `extension` (text) - Agent extension number
  - `status` (text) - Current status: available, busy, paused, unavailable
  - `current_call_id` (uuid, nullable) - Reference to active call
  - `pause_reason` (text, nullable) - Reason if paused
  - `login_time` (timestamptz) - When agent logged in
  - `updated_at` (timestamptz) - Last status update
  - `created_at` (timestamptz) - Record creation time

  ### 2. `calls`
  Stores all call records with detailed information
  - `id` (uuid, primary key)
  - `call_id` (text, unique) - Asterisk unique call ID
  - `caller_number` (text) - Caller phone number
  - `queue` (text) - Queue name (Sales, Support, Accounting)
  - `status` (text) - Call status: queued, active, completed, abandoned
  - `agent_id` (uuid, nullable) - Assigned agent
  - `queue_time` (integer) - Time spent in queue (seconds)
  - `talk_time` (integer) - Duration of call (seconds)
  - `wait_start` (timestamptz) - When call entered queue
  - `answered_at` (timestamptz, nullable) - When call was answered
  - `ended_at` (timestamptz, nullable) - When call ended
  - `created_at` (timestamptz) - Record creation time

  ### 3. `queue_stats`
  Stores aggregated queue statistics for historical analysis
  - `id` (uuid, primary key)
  - `queue` (text) - Queue name
  - `calls_received` (integer) - Total calls received
  - `calls_answered` (integer) - Calls answered
  - `calls_abandoned` (integer) - Calls abandoned
  - `avg_wait_time` (integer) - Average wait time in seconds
  - `avg_talk_time` (integer) - Average talk time in seconds
  - `timestamp` (timestamptz) - Statistics timestamp
  - `created_at` (timestamptz) - Record creation time

  ## Security
  - Enable RLS on all tables
  - Add policies for authenticated access (suitable for internal dashboard)
*/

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
  created_at timestamptz DEFAULT now()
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

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
CREATE INDEX IF NOT EXISTS idx_agents_extension ON agents(extension);
CREATE INDEX IF NOT EXISTS idx_calls_status ON calls(status);
CREATE INDEX IF NOT EXISTS idx_calls_queue ON calls(queue);
CREATE INDEX IF NOT EXISTS idx_calls_agent_id ON calls(agent_id);
CREATE INDEX IF NOT EXISTS idx_calls_call_id ON calls(call_id);
CREATE INDEX IF NOT EXISTS idx_queue_stats_queue ON queue_stats(queue);
CREATE INDEX IF NOT EXISTS idx_queue_stats_timestamp ON queue_stats(timestamp);

-- Enable Row Level Security
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE queue_stats ENABLE ROW LEVEL SECURITY;

-- Create policies for agents table
CREATE POLICY "Allow read access to agents"
  ON agents FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow insert access to agents"
  ON agents FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update access to agents"
  ON agents FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create policies for calls table
CREATE POLICY "Allow read access to calls"
  ON calls FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow insert access to calls"
  ON calls FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Allow update access to calls"
  ON calls FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create policies for queue_stats table
CREATE POLICY "Allow read access to queue_stats"
  ON queue_stats FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow insert access to queue_stats"
  ON queue_stats FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Insert sample agents
INSERT INTO agents (extension, name, status) VALUES
('101', 'Aminata', 'available'),
('102', 'Cheikh', 'available'),
('103', 'Fatou', 'available'),
('104', 'Moussa', 'available'),
('105', 'Coumba', 'available')
ON CONFLICT (extension) DO NOTHING;