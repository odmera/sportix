-- Tabla para almacenar los establecimientos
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
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- Tabla para almacenar los roles
CREATE TABLE roles (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    establishment_id uuid REFERENCES establishments(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz
);

-- Tabla para almacenar los permisos (rutas del menú)
CREATE TABLE permissions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    path TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL,
    icon TEXT
);

-- Tabla intermedia para la relación muchos-a-muchos entre roles y permisos
CREATE TABLE role_permissions (
    role_id uuid REFERENCES roles(id) ON DELETE CASCADE NOT NULL,
    permission_id uuid REFERENCES permissions(id) ON DELETE CASCADE NOT NULL,
    PRIMARY KEY (role_id, permission_id)
);


-- Función RPC para obtener el rol y los permisos de un usuario
CREATE OR REPLACE FUNCTION get_user_role_and_permissions(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_role_id uuid;
    v_role_name text;
    v_permissions json;
BEGIN
    -- 1. Encontrar el role_id del usuario desde la tabla 'users'
    SELECT role_id INTO v_role_id
    FROM public.users
    WHERE id = p_user_id;

    -- Si no se encuentra un rol para el usuario, devolver un resultado vacío o manejar el error
    IF v_role_id IS NULL THEN
        -- Si el email es el del superadmin, darle todos los permisos
        IF EXISTS (SELECT 1 FROM auth.users WHERE id = p_user_id AND email = 'odmera77@hotmail.com') THEN
             SELECT json_agg(json_build_object('path', p.path, 'label', p.label, 'icon', p.icon))
             INTO v_permissions
             FROM permissions p;
             
             RETURN json_build_object(
                'role_name', 'Superadmin',
                'permissions', v_permissions
             );
        ELSE
            RETURN json_build_object(
                'role_name', 'Sin Rol',
                'permissions', '[]'::json
            );
        END IF;
    END IF;

    -- 2. Obtener el nombre del rol
    SELECT name INTO v_role_name
    FROM public.roles
    WHERE id = v_role_id;

    -- 3. Obtener todos los permisos para ese rol
    SELECT json_agg(json_build_object('path', p.path, 'label', p.label, 'icon', p.icon))
    INTO v_permissions
    FROM public.role_permissions rp
    JOIN public.permissions p ON rp.permission_id = p.id
    WHERE rp.role_id = v_role_id;

    -- 4. Devolver el resultado como un objeto JSON
    RETURN json_build_object(
        'role_name', v_role_name,
        'permissions', v_permissions
    );
END;
$$;
