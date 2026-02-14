-- 1. Ensure Time Block Columns Exist
ALTER TABLE time_blocks 
ADD COLUMN IF NOT EXISTS is_money_making boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS is_recurring boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS recurrence_group_id uuid;

-- 2. Ensure Profile Exists for YOU (Run this to fix "My account doesn't exist")
-- This inserts a profile for the currently logged in user if it's missing
INSERT INTO public.profiles (id, email, full_name, color)
SELECTauth.uid(), auth.email(), generate_series(1, 1), '#3b82f6'
FROM auth.users
WHERE id = auth.uid()
ON CONFLICT (id) DO NOTHING;

-- 3. Set up Auto-Creation for FUTURE users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'avatar_url');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
