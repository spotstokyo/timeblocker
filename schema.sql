-- Create a table for public profiles using Supabase Auth
create table profiles (
  id uuid references auth.users not null primary key,
  email text,
  full_name text,
  avatar_url text,
  color text default '#3b82f6', -- Default blue
  updated_at timestamp with time zone
);

-- Enable RLS on profiles
alter table profiles enable row level security;

create policy "Public profiles are viewable by everyone." on profiles
  for select using (true);

create policy "Users can insert their own profile." on profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile." on profiles
  for update using (auth.uid() = id);

-- Create table for time blocks
create table time_blocks (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users not null,
  title text not null,
  start_time timestamp with time zone not null,
  end_time timestamp with time zone not null,
  color text default 'blue',
  description text,
  is_money_making boolean default false,
  is_completed boolean default false,
  is_recurring boolean default false,
  recurrence_group_id uuid,
  recurrence_rule text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on time_blocks
alter table time_blocks enable row level security;

create policy "Users can view their own time blocks." on time_blocks
  for select using (auth.uid() = user_id);

create policy "Users can insert their own time blocks." on time_blocks
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own time blocks." on time_blocks
  for update using (auth.uid() = user_id);

create policy "Users can delete their own time blocks." on time_blocks
  for delete using (auth.uid() = user_id);

-- Create table for shared access
create table shared_access (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references auth.users not null,
  shared_with_email text not null,
  permission_level text check (permission_level in ('view', 'edit')) default 'view',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on shared_access
alter table shared_access enable row level security;

create policy "Users can view who they shared with." on shared_access
  for select using (auth.uid() = owner_id);

create policy "Users can share with others." on shared_access
  for insert with check (auth.uid() = owner_id);

create policy "Users can update their shares." on shared_access
  for update using (auth.uid() = owner_id);

create policy "Users can delete their shares." on shared_access
  for delete using (auth.uid() = owner_id);

-- Policy to allow shared users to see blocks (Advanced RLS)
-- This requires a join or a function to check permissions smoothly, 
-- but for now we will stick to basic "owner" policies and add "shared" policies later 
-- once the basic sharing structure is confirmed.
