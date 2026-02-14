-- Add new columns to time_blocks for Labels and Recurrence
-- We use IF NOT EXISTS to avoid errors if they were partialy applied

alter table time_blocks 
add column if not exists label_id uuid references labels(id) on delete set null,
add column if not exists recurrence_group_id uuid,
add column if not exists is_recurring boolean default false,
add column if not exists recurrence_rule text;

-- Index for performance
create index if not exists idx_time_blocks_recurrence_group_id on time_blocks(recurrence_group_id);
