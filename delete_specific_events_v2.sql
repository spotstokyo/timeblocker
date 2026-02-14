-- INSTRUCTIONS:
-- 1. Replace 'YOUR_EMAIL_HERE' with your login email (e.g., 'test@example.com')
-- 2. Replace 'YOUR_EVENT_TITLE_HERE' with the event name (e.g., 'Ao君')

DELETE FROM time_blocks 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'YOUR_EMAIL_HERE')
AND title = 'YOUR_EVENT_TITLE_HERE';
