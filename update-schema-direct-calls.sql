-- =====================================================
-- STEP 1: Add Direct Calling Support to Database Schema
-- =====================================================

-- Add new columns to calls table for direct calling
ALTER TABLE calls 
ADD COLUMN IF NOT EXISTS call_type text DEFAULT 'queue',
ADD COLUMN IF NOT EXISTS caller_agent_id uuid REFERENCES agents(id),
ADD COLUMN IF NOT EXISTS called_extension text,
ADD COLUMN IF NOT EXISTS call_direction text DEFAULT 'inbound';

-- Create index for new columns
CREATE INDEX IF NOT EXISTS idx_calls_call_type ON calls(call_type);
CREATE INDEX IF NOT EXISTS idx_calls_caller_agent_id ON calls(caller_agent_id);
CREATE INDEX IF NOT EXISTS idx_calls_called_extension ON calls(called_extension);
CREATE INDEX IF NOT EXISTS idx_calls_call_direction ON calls(call_direction);

-- Update existing calls to have proper call_type
UPDATE calls SET call_type = 'queue' WHERE call_type IS NULL;

-- Create a view for direct calls
CREATE OR REPLACE VIEW direct_calls AS
SELECT 
  c.*,
  caller.name as caller_name,
  caller.extension as caller_extension,
  callee.name as callee_name,
  callee.extension as callee_extension
FROM calls c
LEFT JOIN agents caller ON c.caller_agent_id = caller.id
LEFT JOIN agents callee ON c.agent_id = callee.id
WHERE c.call_type = 'direct';

-- Create function to initiate direct call
CREATE OR REPLACE FUNCTION initiate_direct_call(
  p_caller_extension text,
  p_called_extension text
)
RETURNS uuid AS $$
DECLARE
  v_caller_id uuid;
  v_callee_id uuid;
  v_call_id uuid;
  v_call_unique_id text;
BEGIN
  -- Get caller agent ID
  SELECT id INTO v_caller_id 
  FROM agents 
  WHERE extension = p_caller_extension AND is_active = true;
  
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Caller extension % not found or inactive', p_caller_extension;
  END IF;
  
  -- Get callee agent ID
  SELECT id INTO v_callee_id 
  FROM agents 
  WHERE extension = p_called_extension AND is_active = true;
  
  IF v_callee_id IS NULL THEN
    RAISE EXCEPTION 'Called extension % not found or inactive', p_called_extension;
  END IF;
  
  -- Check if caller is available
  IF (SELECT status FROM agents WHERE id = v_caller_id) != 'available' THEN
    RAISE EXCEPTION 'Caller is not available';
  END IF;
  
  -- Check if callee is available
  IF (SELECT status FROM agents WHERE id = v_callee_id) != 'available' THEN
    RAISE EXCEPTION 'Called agent is not available';
  END IF;
  
  -- Generate unique call ID
  v_call_unique_id := 'DIRECT-' || EXTRACT(EPOCH FROM now())::bigint || '-' || 
                      p_caller_extension || '-' || p_called_extension;
  
  -- Create the call record
  INSERT INTO calls (
    call_id,
    caller_number,
    queue,
    status,
    agent_id,
    caller_agent_id,
    called_extension,
    call_type,
    call_direction,
    wait_start
  ) VALUES (
    v_call_unique_id,
    p_caller_extension,
    'direct',
    'ringing',
    v_callee_id,
    v_caller_id,
    p_called_extension,
    'direct',
    'internal',
    now()
  ) RETURNING id INTO v_call_id;
  
  -- Update both agents' status
  UPDATE agents SET 
    status = 'ringing',
    current_call_id = v_call_id,
    updated_at = now()
  WHERE id IN (v_caller_id, v_callee_id);
  
  RETURN v_call_id;
END;
$$ LANGUAGE plpgsql;

-- Create function to answer direct call
CREATE OR REPLACE FUNCTION answer_direct_call(p_call_id uuid)
RETURNS boolean AS $$
DECLARE
  v_caller_id uuid;
  v_callee_id uuid;
BEGIN
  -- Get caller and callee IDs
  SELECT caller_agent_id, agent_id 
  INTO v_caller_id, v_callee_id
  FROM calls 
  WHERE id = p_call_id AND call_type = 'direct' AND status = 'ringing';
  
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Call not found or not in ringing state';
  END IF;
  
  -- Update call status
  UPDATE calls SET 
    status = 'active',
    answered_at = now(),
    queue_time = EXTRACT(EPOCH FROM (now() - wait_start))::integer
  WHERE id = p_call_id;
  
  -- Update both agents' status
  UPDATE agents SET 
    status = 'busy',
    updated_at = now()
  WHERE id IN (v_caller_id, v_callee_id);
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Create function to end direct call
CREATE OR REPLACE FUNCTION end_direct_call(p_call_id uuid)
RETURNS boolean AS $$
DECLARE
  v_caller_id uuid;
  v_callee_id uuid;
  v_answered_at timestamptz;
BEGIN
  -- Get call details
  SELECT caller_agent_id, agent_id, answered_at
  INTO v_caller_id, v_callee_id, v_answered_at
  FROM calls 
  WHERE id = p_call_id AND call_type = 'direct' AND status IN ('ringing', 'active');
  
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Call not found or already ended';
  END IF;
  
  -- Update call status
  UPDATE calls SET 
    status = 'completed',
    ended_at = now(),
    talk_time = CASE 
      WHEN v_answered_at IS NOT NULL THEN 
        EXTRACT(EPOCH FROM (now() - v_answered_at))::integer
      ELSE 0
    END
  WHERE id = p_call_id;
  
  -- Update both agents' status back to available
  UPDATE agents SET 
    status = 'available',
    current_call_id = NULL,
    updated_at = now()
  WHERE id IN (v_caller_id, v_callee_id);
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Create function to reject direct call
CREATE OR REPLACE FUNCTION reject_direct_call(p_call_id uuid)
RETURNS boolean AS $$
DECLARE
  v_caller_id uuid;
  v_callee_id uuid;
BEGIN
  -- Get caller and callee IDs
  SELECT caller_agent_id, agent_id 
  INTO v_caller_id, v_callee_id
  FROM calls 
  WHERE id = p_call_id AND call_type = 'direct' AND status = 'ringing';
  
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Call not found or not in ringing state';
  END IF;
  
  -- Update call status
  UPDATE calls SET 
    status = 'rejected',
    ended_at = now(),
    queue_time = EXTRACT(EPOCH FROM (now() - wait_start))::integer
  WHERE id = p_call_id;
  
  -- Update both agents' status back to available
  UPDATE agents SET 
    status = 'available',
    current_call_id = NULL,
    updated_at = now()
  WHERE id IN (v_caller_id, v_callee_id);
  
  RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Test the functions with sample data
-- SELECT initiate_direct_call('101', '102');
-- SELECT answer_direct_call((SELECT id FROM calls WHERE call_id LIKE 'DIRECT-%' ORDER BY created_at DESC LIMIT 1));
-- SELECT end_direct_call((SELECT id FROM calls WHERE call_id LIKE 'DIRECT-%' ORDER BY created_at DESC LIMIT 1));