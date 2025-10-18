-- Tabla para almacenar la información de los establecimientos
CREATE TABLE public.establishments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    name text NOT NULL,
    address text NULL,
    slogan text NULL,
    description text NULL,
    logo_url text NULL,
    is_enabled boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    owner_first_name text NULL,
    owner_last_name text NULL,
    owner_identification text NULL,
    owner_phone text NULL,
    CONSTRAINT establishments_pkey PRIMARY KEY (id),
    CONSTRAINT establishments_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id)
);
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated user to insert" ON public.establishments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow owner to read" ON public.establishments FOR SELECT USING (auth.uid() = owner_id);


-- Tabla para almacenar los roles
CREATE TABLE public.roles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name character varying NOT NULL,
    establishment_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    CONSTRAINT roles_pkey PRIMARY KEY (id),
    CONSTRAINT roles_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES establishments(id)
);
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow owner to manage roles" ON public.roles FOR ALL USING (
    establishment_id IN (
        SELECT id FROM public.establishments WHERE owner_id = auth.uid()
    )
);


-- Tabla para almacenar los permisos/rutas del menú
CREATE TABLE public.permissions (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    "path" text NOT NULL,
    label text NOT NULL,
    icon text NULL, -- nombre del icono de lucide-react
    CONSTRAINT permissions_pkey PRIMARY KEY (id),
    CONSTRAINT permissions_path_key UNIQUE (path)
);
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access" ON public.permissions FOR SELECT USING (true);


-- Tabla intermedia para la relación muchos-a-muchos entre roles y permisos
CREATE TABLE public.role_permissions (
    role_id uuid NOT NULL,
    permission_id uuid NOT NULL,
    CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id),
    CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
    CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
);
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
-- Solo el dueño del establecimiento puede ver y gestionar los permisos de sus roles.
CREATE POLICY "Allow owner to manage role permissions" ON public.role_permissions FOR ALL USING (
    role_id IN (
        SELECT r.id FROM roles r
        JOIN establishments e ON r.establishment_id = e.id
        WHERE e.owner_id = auth.uid()
    )
);


-- Tabla para usuarios/empleados con acceso al sistema
CREATE TABLE public.users (
    id uuid NOT NULL, -- Coincide con auth.users.id
    establishment_id uuid NOT NULL,
    role_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_pkey PRIMARY KEY (id),
    CONSTRAINT users_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES public.establishments(id),
    CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id),
    CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id)
);
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow owner to manage users" ON public.users FOR ALL USING (
    establishment_id IN (
        SELECT id FROM public.establishments WHERE owner_id = auth.uid()
    )
);

-- Función para obtener el rol y nombre de un usuario
create or replace function public.get_user_role(p_user_id uuid)
returns table(role_id uuid, role_name text)
language plpgsql
as $$
declare
    user_email text;
begin
    -- Check if the user is the super admin by email
    select raw_user_meta_data->>'email' into user_email from auth.users where id = p_user_id;

    if user_email = 'odmera77@hotmail.com' then
        return query select null::uuid, 'Super Admin'::text;
    else
        -- For regular users, join to get their role name
        return query
        select
            r.id,
            r.name
        from
            public.users u
        join
            public.roles r on u.role_id = r.id
        where
            u.id = p_user_id;
    end if;
end;
$$;


-- Función para obtener los permisos de un rol específico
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
        public.role_permissions rp
    join
        public.permissions p on rp.permission_id = p.id
    where
        rp.role_id = p_role_id;
end;
$$;


-- Insertar los permisos iniciales en la tabla permissions
INSERT INTO public.permissions (path, label, icon) VALUES
    ('/dashboard', 'Dashboard', 'LayoutDashboard'),
    ('/dashboard/agenda', 'Agenda', 'Calendar'),
    ('/dashboard/profesionales', 'Profesionales', 'Scissors'),
    ('/dashboard/servicios', 'Servicios', 'Users'), -- Icono cambiado a Users
    ('/dashboard/caja', 'Caja', 'Banknote'),
    ('/dashboard/inventario', 'Inventario', 'Boxes'),
    ('/dashboard/usuarios', 'Usuarios', 'UserPlus'),
    ('/dashboard/configuracion', 'Configuración', 'Settings'),
    ('/dashboard/negocios', 'Negocios', 'Store')
ON CONFLICT (path) DO NOTHING;
