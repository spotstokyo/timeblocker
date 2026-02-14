-- Only run this command to add the missing column
ALTER TABLE time_blocks 
ADD COLUMN IF NOT EXISTS recurrence_rule text;
