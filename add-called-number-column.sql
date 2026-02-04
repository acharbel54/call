-- Add called_number column to calls table
ALTER TABLE calls ADD COLUMN IF NOT EXISTS called_number text;