-- Create a table for labels
create table if not exists labels (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  color text not null,
  created_at timestamp with time zone default now()
);

-- Enable RLS on labels
alter table labels enable row level security;

-- Policies for labels
create policy "Users can view their own labels"
  on labels for select
  using (auth.uid() = user_id);

create policy "Users can insert their own labels"
  on labels for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own labels"
  on labels for update
  using (auth.uid() = user_id);

create policy "Users can delete their own labels"
  on labels for delete
  using (auth.uid() = user_id);

-- Add new columns to time_blocks for Labels and Recurrence
alter table time_blocks 
add column if not exists label_id uuid references labels(id) on delete set null,
add column if not exists recurrence_group_id uuid, -- Identifies a series of recurring events
add column if not exists is_recurring boolean default false,
add column if not exists recurrence_rule text; -- JSON or text description of the rule (optional, for reference)

-- Index for performance
create index if not exists idx_time_blocks_recurrence_group_id on time_blocks(recurrence_group_id);
