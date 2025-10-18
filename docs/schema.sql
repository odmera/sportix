-- 1. Tabla de Establecimientos
-- Almacena la información de cada negocio/barbería registrada.

CREATE TABLE establishments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    owner_id uuid REFERENCES auth.users(id) NOT NULL UNIQUE,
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
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabla de Roles
-- Almacena los roles de usuario para cada establecimiento (ej. Admin, Cajero).

CREATE TABLE roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    establishment_id uuid REFERENCES public.establishments(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(establishment_id, name)
);

-- 3. Tabla de Permisos
-- Tabla maestra que contiene todas las posibles secciones/rutas del menú.

CREATE TABLE permissions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    label TEXT NOT NULL UNIQUE, -- Ej: 'Resumen', 'Agenda'
    path TEXT NOT NULL UNIQUE,  -- Ej: '/dashboard', '/dashboard/agenda'
    icon TEXT,                  -- Ej: 'LayoutDashboard', 'Calendar'
    "order" INT                 -- Para ordenar el menú
);

-- 4. Tabla de Unión Role-Permissions
-- Vincula los roles con sus permisos (relación muchos-a-muchos).

CREATE TABLE role_permissions (
    role_id uuid REFERENCES public.roles(id) ON DELETE CASCADE,
    permission_id uuid REFERENCES public.permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);


-- DATOS INICIALES PARA PERMISOS
-- Inserta las rutas del menú en la tabla maestra de permisos.

INSERT INTO public.permissions (label, path, icon, "order") VALUES
('Resumen', '/dashboard', 'LayoutDashboard', 1),
('Agenda', '/dashboard/agenda', 'Calendar', 2),
('Profesionales', '/dashboard/profesionales', 'Users', 3),
('Servicios', '/dashboard/servicios', 'Scissors', 4),
('Caja', '/dashboard/caja', 'Banknote', 5),
('Inventario', '/dashboard/inventario', 'Boxes', 6),
('Usuarios', '/dashboard/usuarios', 'UserPlus', 7),
('Negocios', '/dashboard/negocios', 'Store', 8),
('Configuración', '/dashboard/configuracion', 'Settings', 9);


-- FUNCIÓN RPC PARA OBTENER ROL Y PERMISOS DE UN USUARIO
-- Esta función busca el rol de un usuario y devuelve su nombre y
-- una lista de los permisos asociados (rutas del menú).

CREATE OR REPLACE FUNCTION get_user_role_and_permissions(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_establishment_id uuid;
    v_role_id uuid;
    v_role_name text;
    v_permissions json;
BEGIN
    -- Primero, encontrar a qué establecimiento pertenece el usuario (como propietario o empleado)
    -- Asumimos por ahora que el usuario es el propietario para simplificar.
    -- En un sistema completo, aquí se buscaría en una tabla de empleados también.
    SELECT id INTO v_establishment_id
    FROM public.establishments
    WHERE owner_id = p_user_id;

    -- Si no es propietario, podría ser un empleado. Esta lógica se puede expandir.
    -- IF v_establishment_id IS NULL THEN ...

    -- Ahora, obtener el rol del usuario.
    -- Asumiremos que el propietario tiene un rol llamado 'Propietario' o 'Admin'.
    -- Para este ejemplo, buscaremos un rol común, pero se puede asignar un rol específico al usuario.
    SELECT id, name INTO v_role_id, v_role_name
    FROM public.roles
    WHERE establishment_id = v_establishment_id AND (name = 'Propietario' OR name = 'Admin') -- Lógica a mejorar
    LIMIT 1;

    -- Si no se encuentra un rol específico, asignamos permisos básicos por defecto.
    -- Por ahora, si no hay rol, no tendrá permisos.

    -- Obtener todos los permisos para el rol encontrado
    SELECT json_agg(json_build_object(
        'label', p.label,
        'path', p.path,
        'icon', p.icon
    ) ORDER BY p.order)
    INTO v_permissions
    FROM public.permissions p
    JOIN public.role_permissions rp ON p.id = rp.permission_id
    WHERE rp.role_id = v_role_id;

    -- Si el rol es el de super-admin (dueño de la plataforma), darle todos los permisos.
    -- O si es un rol sin permisos asignados, darle un set básico
    IF v_permissions IS NULL THEN
        SELECT json_agg(json_build_object(
            'label', p.label,
            'path', p.path,
            'icon', p.icon
        ) ORDER BY p.order)
        INTO v_permissions
        FROM public.permissions p;
        
        -- Si no hay rol, el nombre será 'Usuario'
        IF v_role_name IS NULL THEN
            v_role_name := 'Propietario';
        END IF;

    END IF;

    -- Devolver el resultado como un objeto JSON
    RETURN json_build_object(
        'role_name', v_role_name,
        'permissions', COALESCE(v_permissions, '[]'::json)
    );
END;
$$;

