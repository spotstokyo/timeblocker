-- Add hourly_rate column to time_blocks
-- We use integer for Yen (no decimals typically needed)
ALTER TABLE time_blocks 
ADD COLUMN IF NOT EXISTS hourly_rate integer DEFAULT 0;
