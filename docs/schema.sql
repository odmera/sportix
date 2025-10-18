
-- ===============================================================================================
-- 1. FUNCTIONS & TRIGGERS for `auth.users` synchronization
-- ===============================================================================================

-- Function to be called by the trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- Insert a new row into public.users, taking id and email from the new auth.users record.
  -- Other fields like first_name, last_name, establishment_id, role_id will be updated
  -- by the application logic after the user record is created.
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

-- Trigger to execute the function after a new user is created in auth.users
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- ===============================================================================================
-- 2. RPC (Remote Procedure Call) FUNCTIONS for application logic
-- ===============================================================================================

-- Function to get a user's role_id and role_name
create or replace function public.get_user_role(p_user_id uuid)
returns table(role_id uuid, role_name text)
language plpgsql
as $$
begin
    return query
    select
        u.role_id,
        r.name
    from
        public.users u
    join
        public.roles r on u.role_id = r.id
    where
        u.id = p_user_id;
end;
$$;


-- Function to get all permissions for a given role_id
create or replace function public.get_role_permissions(p_role_id uuid)
returns table(path text, label text, icon text)
language plpgsql
as $$
begin
    return query
    select
        p.path,
        p.label,
        p.icon
    from
        public.permissions p
    join
        public.role_permissions rp on p.id = rp.permission_id
    where
        rp.role_id = p_role_id;
end;
$$;


-- Function to create a new establishment and its owner in a single transaction
create or replace function public.create_establishment_with_owner(
    p_email text,
    p_password text,
    p_owner_first_name text,
    p_owner_last_name text,
    p_owner_identification text,
    p_owner_phone text,
    p_establishment_name text,
    p_address text,
    p_slogan text,
    p_description text,
    p_logo_url text
)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid;
  v_establishment_id uuid;
  v_admin_role_id uuid;
  v_permission_id uuid;
begin
  -- 1. Create the user in Supabase Auth and get the new user's ID
  v_user_id := auth.uid FROM auth.users WHERE email = p_email;
  IF v_user_id IS NULL THEN
    v_user_id := (SELECT id FROM auth.users WHERE email = p_email);
    IF v_user_id IS NULL THEN
      INSERT INTO auth.users (email, encrypted_password, role, raw_app_meta_data)
      VALUES (p_email, crypt(p_password, gen_salt('bf')), 'authenticated', jsonb_build_object('provider', 'email'))
      RETURNING id INTO v_user_id;
    END IF;
  END IF;

  -- The `on_auth_user_created` trigger will automatically create a corresponding
  -- entry in `public.users`. We will update it later.

  -- 2. Insert the establishment data
  insert into public.establishments (
    owner_id, name, address, slogan, description, logo_url,
    owner_first_name, owner_last_name, owner_identification, owner_phone
  ) values (
    v_user_id, p_establishment_name, p_address, p_slogan, p_description, p_logo_url,
    p_owner_first_name, p_owner_last_name, p_owner_identification, p_owner_phone
  ) returning id into v_establishment_id;

  -- 3. Create the 'Administrador' role for this new establishment
  insert into public.roles (name, establishment_id)
  values ('Administrador', v_establishment_id)
  returning id into v_admin_role_id;

  -- 4. Link all permissions (except for '/dashboard/negocios') to the new role
  for v_permission_id in select id from public.permissions where path <> '/dashboard/negocios' loop
    insert into public.role_permissions (role_id, permission_id)
    values (v_admin_role_id, v_permission_id);
  end loop;

  -- 5. Associate the new user with the establishment, role, and names
  update public.users
  set
    establishment_id = v_establishment_id,
    role_id = v_admin_role_id,
    first_name = p_owner_first_name,
    last_name = p_owner_last_name
  where
    id = v_user_id;

end;
$$;


-- ===============================================================================================
-- 3. RLS (Row-Level Security) POLICIES
-- ===============================================================================================

-- Enable RLS on all relevant tables
alter table public.establishments enable row level security;
alter table public.users enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;

-- Drop existing policies to prevent conflicts
drop policy if exists "Allow individual users to update their own records" on public.users;
drop policy if exists "Allow admin access to all users" on public.users;
drop policy if exists "Allow authenticated users to read permissions" on public.permissions;
drop policy if exists "Allow authenticated users to read roles" on public.roles;
drop policy if exists "Allow authenticated users to read role_permissions" on public.role_permissions;
drop policy if exists "Allow users to view their own establishment" on public.establishments;


-- POLICIES for `users` table
create policy "Allow individual users to update their own records" on public.users
  for update using (auth.uid() = id);

create policy "Allow admin access to all users" on public.users
  for select using ((get_user_role(auth.uid())).role_name = 'Super Admin');


-- POLICIES for `permissions`, `roles`, `role_permissions`
-- These are typically admin-only or read-only for most users
create policy "Allow authenticated users to read permissions" on public.permissions
  for select to authenticated using (true);

create policy "Allow authenticated users to read roles" on public.roles
  for select to authenticated using (true);

create policy "Allow authenticated users to read role_permissions" on public.role_permissions
  for select to authenticated using (true);


-- POLICY for `establishments` table
create policy "Allow users to view their own establishment" on public.establishments
  for select using (auth.uid() = owner_id);

