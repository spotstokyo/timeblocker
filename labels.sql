-- Create a table for labels
create table labels (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users not null,
  name text not null,
  color text not null,
  created_at timestamp with time zone default now()
);

-- Add label_id to time_blocks
alter table time_blocks 
add column label_id uuid references labels(id) on delete set null;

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

-- Create some default labels for new users (optional, can be done via trigger or frontend)
