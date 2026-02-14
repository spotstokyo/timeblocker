-- ⚠️ WARNING: THIS WILL DELETE ALL YOUR EVENTS
-- Run this to wipe your schedule clean and start over.

DELETE FROM time_blocks 
WHERE user_id = auth.uid();
