-- 1. Tabla de Establecimientos
CREATE TABLE establishments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id uuid REFERENCES auth.users(id) NOT NULL,
    name TEXT NOT NULL,
    address TEXT,
    slogan TEXT,
    description TEXT,
    logo_url TEXT,
    owner_first_name TEXT,
    owner_last_name TEXT,
    owner_identification TEXT,
    owner_phone TEXT,
    is_enabled BOOLEAN DEFAULT true,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- Habilitar RLS
ALTER TABLE establishments ENABLE ROW LEVEL SECURITY;

-- Política: Los usuarios autenticados pueden crear establecimientos.
CREATE POLICY "Allow authenticated inserts" ON establishments
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Política: Los propietarios pueden ver y editar sus propios establecimientos.
CREATE POLICY "Allow owners to read and update" ON establishments
  FOR ALL USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 2. Tabla de Roles
CREATE TABLE roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    establishment_id uuid REFERENCES establishments(id) NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- 3. Tabla de Permisos (Fuente única de verdad para las rutas del menú)
CREATE TABLE permissions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL,
    icon TEXT -- ej: 'LayoutDashboard', 'Calendar', etc.
);

-- 4. Tabla de Unión para Roles y Permisos (Muchos a Muchos)
CREATE TABLE role_permissions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    role_id uuid REFERENCES roles(id) ON DELETE CASCADE,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE,
    UNIQUE (role_id, permission_id)
);


-- 5. Tabla de Usuarios (Empleados)
-- Se modifica la tabla 'users' de backend.json para incluir role_id
CREATE TABLE users (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) UNIQUE NOT NULL, -- Vínculo a Supabase Auth
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role_id uuid REFERENCES roles(id),
    establishment_id uuid REFERENCES establishments(id) NOT NULL,
    created_at timestamptz DEFAULT now()
);


-- DATOS INICIALES PARA PERMISOS
-- Poblar la tabla de permisos con todas las secciones disponibles en la app
INSERT INTO permissions (path, label, icon) VALUES
    ('/dashboard', 'Resumen', 'LayoutDashboard'),
    ('/dashboard/agenda', 'Agenda', 'Calendar'),
    ('/dashboard/profesionales', 'Profesionales', 'Users'),
    ('/dashboard/servicios', 'Servicios', 'Scissors'),
    ('/dashboard/caja', 'Caja', 'Banknote'),
    ('/dashboard/inventario', 'Inventario', 'Boxes'),
    ('/dashboard/usuarios', 'Usuarios', 'UserPlus'),
    ('/dashboard/negocios', 'Negocios', 'Store'),
    ('/dashboard/configuracion', 'Configuración', 'Settings')
ON CONFLICT (path) DO NOTHING;


-- FUNCIÓN RPC 1: Obtener el rol de un usuario
create or replace function get_user_role(p_user_id uuid)
returns table (
    role_name text,
    role_id uuid
)
language plpgsql
as $$
begin
    return query
    select 
        r.name,
        r.id
    from users u
    join roles r on u.role_id = r.id
    where u.user_id = p_user_id;
end;
$$;

-- FUNCIÓN RPC 2: Obtener los permisos de un rol
create or replace function get_role_permissions(p_role_id uuid)
returns table (
    path text,
    label text,
    icon text
)
language plpgsql
as $$
begin
    return query
    select
        p.path,
        p.label,
        p.icon
    from role_permissions rp
    join permissions p on rp.permission_id = p.id
    where rp.role_id = p_role_id;
end;
$$;
