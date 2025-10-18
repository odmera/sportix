-- Create permissions table
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  label text not null,
  icon text not null,
  unique (path)
);
-- Create roles table
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  establishment_id uuid references public.establishments (id) on delete cascade,
  unique (name, establishment_id)
);
-- Create role_permissions junction table
create table if not exists public.role_permissions (
  role_id uuid references public.roles (id) on delete cascade,
  permission_id uuid references public.permissions (id) on delete cascade,
  primary key (role_id, permission_id)
);
-- Create establishments table
create table if not exists public.establishments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) not null,
  name text not null,
  address text,
  slogan text,
  description text,
  logo_url text,
  owner_first_name text,
  owner_last_name text,
  owner_identification text,
  owner_phone text
);

-- Create users table (for employees with login access)
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text,
  establishment_id uuid references public.establishments (id) on delete set null,
  role_id uuid references public.roles (id) on delete set null
);

-- Function to get user role info
create
or replace function public.get_user_role (p_user_id uuid) returns table (role_id uuid, role_name text) as $$
begin
  return query
  select
    r.id,
    r.name
  from
    public.users u
    join public.roles r on u.role_id = r.id
  where
    u.id = p_user_id;
end;
$$ language plpgsql security definer;


-- Function to get permissions for a role
create
or replace function public.get_role_permissions (p_role_id uuid) returns table (path text, label text, icon text) as $$
begin
  return query
  select
    p.path,
    p.label,
    p.icon
  from
    public.role_permissions rp
    join public.permissions p on rp.permission_id = p.id
  where
    rp.role_id = p_role_id;
end;
$$ language plpgsql security definer;


-- Function to handle new user creation
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'first_name' || ' ' || new.raw_user_meta_data->>'last_name', new.email);
  return new;
end;
$$;

-- Trigger to call the function on new user signup
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Enable RLS for all tables
alter table public.permissions enable row level security;
alter table public.roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.establishments enable row level security;
alter table public.users enable row level security;

-- Policies for 'users' table
drop policy if exists "Allow individual users to update their own records" on public.users;
create policy "Allow individual users to update their own records"
  on public.users for update
  using (auth.uid() = id);

drop policy if exists "Allow admins to read all user records" on public.users;
create policy "Allow admins to read all user records"
  on public.users for select
  using (
    (select role_name from get_user_role(auth.uid())) = 'Super Admin'
  );

drop policy if exists "Allow admins to insert user records" on public.users;
create policy "Allow admins to insert user records"
  on public.users for insert
  with check (
    (select role_name from get_user_role(auth.uid())) = 'Super Admin'
  );

drop policy if exists "Allow admins to delete user records" on public.users;
create policy "Allow admins to delete user records"
  on public.users for delete
  using (
    (select role_name from get_user_role(auth.uid())) = 'Super Admin'
  );

-- Policies for other tables (make them public for read, restricted for write)
drop policy if exists "Allow public read access" on public.permissions;
create policy "Allow public read access" on public.permissions for select using (true);

drop policy if exists "Allow public read access" on public.roles;
create policy "Allow public read access" on public.roles for select using (true);

drop policy if exists "Allow public read access" on public.role_permissions;
create policy "Allow public read access" on public.role_permissions for select using (true);

drop policy if exists "Allow public read access" on public.establishments;
create policy "Allow public read access" on public.establishments for select using (true);

drop policy if exists "Allow admin write access" on public.permissions;
create policy "Allow admin write access" on public.permissions for all
  using ((select role_name from get_user_role(auth.uid())) = 'Super Admin')
  with check ((select role_name from get_user_role(auth.uid())) = 'Super Admin');

drop policy if exists "Allow admin write access" on public.roles;
create policy "Allow admin write access" on public.roles for all
  using ((select role_name from get_user_role(auth.uid())) = 'Super Admin')
  with check ((select role_name from get_user_role(auth.uid())) = 'Super Admin');
  
drop policy if exists "Allow admin write access" on public.role_permissions;
create policy "Allow admin write access" on public.role_permissions for all
  using ((select role_name from get_user_role(auth.uid())) = 'Super Admin')
  with check ((select role_name from get_user_role(auth.uid())) = 'Super Admin');

drop policy if exists "Allow admin write access" on public.establishments;
create policy "Allow admin write access" on public.establishments for all
  using ((select role_name from get_user_role(auth.uid())) = 'Super Admin')
  with check ((select role_name from get_user_role(auth.uid())) = 'Super Admin');

