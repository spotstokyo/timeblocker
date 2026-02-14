-- Link events that have the same Title, Weekday, Start Time, and Duration
WITH potential_groups AS (
  SELECT 
    user_id,
    title,
    EXTRACT(DOW FROM start_time) as dow,
    start_time::time as time_of_day,
    end_time - start_time as duration,
    COUNT(*) as count
  FROM time_blocks
  WHERE recurrence_group_id IS NULL -- Only look at unlinked blocks
  GROUP BY 1, 2, 3, 4, 5
  HAVING COUNT(*) > 1 -- Only groups with more than 1 event
),
new_groups AS (
  SELECT 
    potential_groups.*,
    gen_random_uuid() as new_group_id
  FROM potential_groups
)
UPDATE time_blocks tb
SET 
  recurrence_group_id = ng.new_group_id,
  is_recurring = true
FROM new_groups ng
WHERE 
  tb.user_id = ng.user_id
  AND tb.title = ng.title
  AND EXTRACT(DOW FROM tb.start_time) = ng.dow
  AND tb.start_time::time = ng.time_of_day
  AND (tb.end_time - tb.start_time) = ng.duration
  AND tb.recurrence_group_id IS NULL;
