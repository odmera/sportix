-- This is the setup for the 'users' table and its associated trigger.
-- This should be run in the Supabase SQL Editor.

-- 1. Create the 'users' table
-- This table will store additional user data that is not in auth.users.
-- It's linked by the user's ID from auth.users.
CREATE TABLE IF NOT EXISTS public.users (
  id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id),
  first_name text,
  last_name text,
  role_id uuid REFERENCES public.roles(id),
  establishment_id uuid REFERENCES public.establishments(id)
);

-- 2. Create the function to handle new user creation
-- This function will be called by a trigger whenever a new user signs up.
-- It copies the user's ID and metadata into the public 'users' table.
-- It now correctly reads from `raw_user_meta_data`.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, first_name, last_name)
  values (
    new.id,
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name'
  );
  return new;
end;
$$;

-- 3. Create the trigger
-- This trigger fires after a new user is created in the auth.users table
-- and calls the handle_new_user function.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- 4. RPC Functions for permissions
-- Gets the user's role_id and role_name
create or replace function get_user_role(p_user_id uuid)
returns table (role_id uuid, role_name text)
language plpgsql
as $$
begin
    return query
    select u.role_id, r.name as role_name
    from public.users u
    join public.roles r on u.role_id = r.id
    where u.id = p_user_id;
end;
$$;

-- Gets all permission paths for a given role_id
create or replace function get_role_permissions(p_role_id uuid)
returns table (path text)
language plpgsql
as $$
begin
    return query
    select p.path
    from public.role_permissions rp
    join public.permissions p on rp.permission_id = p.id
    where rp.role_id = p_role_id;
end;
$$;

-- 5. RLS Policies for 'users' table
-- It's important to set up Row Level Security to protect user data.
drop policy if exists "Allow individual users to update their own records" on public.users;
create policy "Allow individual users to update their own records"
on public.users for update
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "Allow admins to manage users" on public.users;
create policy "Allow admins to manage users"
on public.users for all
using (
  (SELECT role_name FROM get_user_role(auth.uid())) = 'Super Admin'
);

