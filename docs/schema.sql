-- Tabla para almacenar la información de los establecimientos.
CREATE TABLE
  public.establishments (
    id UUID DEFAULT gen_random_uuid () PRIMARY KEY,
    owner_id UUID NOT NULL REFERENCES auth.users (id),
    name TEXT NOT NULL,
    address TEXT,
    slogan TEXT,
    description TEXT,
    is_enabled BOOLEAN DEFAULT TRUE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ,
    owner_first_name TEXT,
    owner_last_name TEXT,
    owner_identification TEXT,
    owner_phone TEXT,
    logo_url TEXT
  );

-- Tabla para almacenar los roles de cada establecimiento.
CREATE TABLE
  public.roles (
    id UUID DEFAULT gen_random_uuid () PRIMARY KEY,
    establishment_id UUID NOT NULL REFERENCES public.establishments (id),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
  );

-- Tabla para almacenar los usuarios (empleados) de cada establecimiento.
CREATE TABLE
  public.users (
    id UUID DEFAULT gen_random_uuid () PRIMARY KEY,
    establishment_id UUID NOT NULL REFERENCES public.establishments (id),
    user_id UUID NOT NULL REFERENCES auth.users (id),
    role_id UUID NOT NULL REFERENCES public.roles (id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ
  );

-- Tabla para almacenar todos los permisos/rutas disponibles en la aplicación.
CREATE TABLE
  public.permissions (
    id UUID DEFAULT gen_random_uuid () PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL,
    icon TEXT
  );

-- Tabla intermedia para la relación muchos-a-muchos entre roles y permisos.
CREATE TABLE
  public.role_permissions (
    role_id UUID NOT NULL REFERENCES public.roles (id),
    permission_id UUID NOT NULL REFERENCES public.permissions (id),
    PRIMARY KEY (role_id, permission_id)
  );

-- Función para obtener el rol (ID y nombre) de un usuario.
create or replace function get_user_role(p_user_id uuid)
returns table (role_id uuid, role_name text)
language sql
security definer
as $$
  select
    r.id as role_id,
    r.name as role_name
  from public.users as u
  join public.roles as r on u.role_id = r.id
  where u.user_id = p_user_id;
$$;

-- Función para obtener los permisos de un rol específico.
create or replace function get_role_permissions(p_role_id uuid)
returns table (path text, label text, icon text)
language sql
security definer
as $$
  select 
    p.path,
    p.label,
    p.icon
  from public.role_permissions as rp
  join public.permissions as p on rp.permission_id = p.id
  where rp.role_id = p_role_id;
$$;