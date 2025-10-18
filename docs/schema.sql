-- Tabla para almacenar los establecimientos (negocios)
CREATE TABLE establishments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid REFERENCES auth.users(id) NOT NULL,
    name text NOT NULL,
    address text,
    slogan text,
    description text,
    logo_url text, -- Columna para el logo añadida
    owner_first_name text,
    owner_last_name text,
    owner_identification text,
    owner_phone text,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz
);

-- Tabla para almacenar los roles de usuario para cada establecimiento
CREATE TABLE roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    establishment_id uuid REFERENCES establishments(id) ON DELETE CASCADE NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL,
    updated_at timestamptz,
    -- La columna permissions ya no se usa, se gestiona con la tabla role_permissions
    UNIQUE (name, establishment_id) -- Un rol debe tener un nombre único por establecimiento
);

-- Tabla para definir todos los permisos/rutas disponibles en la aplicación
CREATE TABLE permissions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    path text NOT NULL UNIQUE, -- Ej: '/dashboard/caja'
    label text NOT NULL,        -- Ej: 'Caja'
    icon text                 -- Ej: 'Banknote' (nombre del icono de lucide-react)
);

-- Tabla intermedia para la relación muchos-a-muchos entre roles y permisos
CREATE TABLE role_permissions (
    role_id uuid REFERENCES roles(id) ON DELETE CASCADE NOT NULL,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE NOT NULL,
    PRIMARY KEY (role_id, permission_id) -- Clave primaria compuesta
);

-- Tabla para los usuarios (empleados) que pueden iniciar sesión
CREATE TABLE users (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- Coincide con el UID de Supabase Auth
    establishment_id uuid REFERENCES establishments(id) ON DELETE CASCADE NOT NULL,
    role_id uuid REFERENCES roles(id) ON DELETE SET NULL,
    full_name text NOT NULL,
    email text UNIQUE NOT NULL,
    created_at timestamptz DEFAULT now() NOT NULL
);


-- Función para obtener el rol de un usuario
CREATE OR REPLACE FUNCTION get_user_role(p_user_id uuid)
RETURNS TABLE (role_id uuid, role_name text) AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id AS role_id,
        r.name AS role_name
    FROM
        public.users u
    JOIN
        public.roles r ON u.role_id = r.id
    WHERE
        u.id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Función para obtener los permisos de un rol específico
CREATE OR REPLACE FUNCTION get_role_permissions(p_role_id uuid)
RETURNS TABLE (path text, label text, icon text) AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.path,
        p.label,
        p.icon
    FROM
        public.role_permissions rp
    JOIN
        public.permissions p ON rp.permission_id = p.id
    WHERE
        rp.role_id = p_role_id
    -- Asegurarse de que el resumen siempre esté incluido si hay algún permiso
    UNION ALL
    SELECT
        '/dashboard',
        'Resumen',
        'LayoutDashboard'
    WHERE EXISTS (
        SELECT 1 FROM public.role_permissions rp WHERE rp.role_id = p_role_id
    )
    LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- Datos iniciales para la tabla de permisos
INSERT INTO public.permissions (path, label, icon) VALUES
    ('/dashboard', 'Resumen', 'LayoutDashboard'),
    ('/dashboard/agenda', 'Agenda', 'Calendar'),
    ('/dashboard/profesionales', 'Profesionales', 'Users'),
    ('/dashboard/servicios', 'Servicios', 'Scissors'),
    ('/dashboard/caja', 'Caja', 'Banknote'),
    ('/dashboard/inventario', 'Inventario', 'Boxes'),
    ('/dashboard/usuarios', 'Usuarios', 'UserPlus'),
    ('/dashboard/configuracion', 'Configuración', 'Settings'),
    ('/dashboard/negocios', 'Negocios', 'Store')
ON CONFLICT (path) DO NOTHING;
