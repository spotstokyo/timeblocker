-- Replace 'YOUR_EVENT_TITLE_HERE' with the name of the events you want to delete
-- Example: 'Gym' or 'Meeting'

DELETE FROM time_blocks 
WHERE user_id = auth.uid() 
AND title = 'YOUR_EVENT_TITLE_HERE';
