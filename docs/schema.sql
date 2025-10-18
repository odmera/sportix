
-- Drop existing functions and trigger to ensure a clean setup
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user;
drop function if exists public.get_user_role;
drop function if exists public.get_role_permissions;

--
-- Name: establishments; Type: TABLE; Schema: public
--
CREATE TABLE public.establishments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_id uuid NOT NULL,
    name character varying NOT NULL,
    address text,
    slogan text,
    description text,
    logo_url text,
    owner_first_name character varying,
    owner_last_name character varying,
    owner_identification character varying,
    owner_phone character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE public.establishments OWNER TO postgres;

--
-- Name: permissions; Type: TABLE; Schema: public
--
CREATE TABLE public.permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    path character varying NOT NULL,
    label character varying NOT NULL,
    icon character varying
);

ALTER TABLE public.permissions OWNER TO postgres;

--
-- Name: role_permissions; Type: TABLE; Schema: public
--
CREATE TABLE public.role_permissions (
    role_id uuid NOT NULL,
    permission_id uuid NOT NULL
);

ALTER TABLE public.role_permissions OWNER TO postgres;

--
-- Name: roles; Type: TABLE; Schema: public
--
CREATE TABLE public.roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    establishment_id uuid NOT NULL
);

ALTER TABLE public.roles OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public
--
CREATE TABLE public.users (
    id uuid NOT NULL,
    first_name character varying,
    last_name character varying,
    email character varying,
    role_id uuid,
    establishment_id uuid
);

ALTER TABLE public.users OWNER TO postgres;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public
--
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, first_name, last_name)
  values (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name');
  return new;
end;
$$;

--
-- Name: on_auth_user_created; Type: TRIGGER; Schema: auth;
--
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


--
-- Name: get_user_role(uuid); Type: FUNCTION; Schema: public
--
CREATE FUNCTION public.get_user_role(p_user_id uuid) RETURNS TABLE(role_id uuid, role_name text)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        r.id as role_id,
        r.name as role_name
    FROM
        public.users u
    JOIN
        public.roles r ON u.role_id = r.id
    WHERE
        u.id = p_user_id;
END;
$$;

ALTER FUNCTION public.get_user_role(p_user_id uuid) OWNER TO postgres;

--
-- Name: get_role_permissions(uuid); Type: FUNCTION; Schema: public
--
CREATE FUNCTION public.get_role_permissions(p_role_id uuid) RETURNS TABLE(path character varying, label character varying, icon character varying)
    LANGUAGE plpgsql
    AS $$
BEGIN
    RETURN QUERY
    SELECT
        p.path,
        p.label,
        p.icon
    FROM
        public.permissions p
    JOIN
        public.role_permissions rp ON p.id = rp.permission_id
    WHERE
        rp.role_id = p_role_id;
END;
$$;

ALTER FUNCTION public.get_role_permissions(p_role_id uuid) OWNER TO postgres;


--
-- PRIMARY KEYS
--
ALTER TABLE ONLY public.establishments
    ADD CONSTRAINT establishments_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.permissions
    ADD CONSTRAINT permissions_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id);

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- FOREIGN KEYS
--
ALTER TABLE ONLY public.establishments
    ADD CONSTRAINT establishments_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id);

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.roles
    ADD CONSTRAINT roles_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES public.establishments(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES public.establishments(id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id);

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id);

--
-- RLS
--
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated users to read permissions" ON public.permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read role_permissions" ON public.role_permissions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read roles" ON public.roles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow authenticated users to read users" ON public.users FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow users to read their own establishment" ON public.establishments FOR SELECT USING ((auth.uid() = owner_id));
CREATE POLICY "Allow admin to do anything" ON public.establishments FOR ALL USING (( SELECT count(*) FROM public.users WHERE ((public.users.id = auth.uid()) AND (public.users.role_id = '1a91737e-6979-450f-ada0-09355694383e'::uuid))) > 0));


--
-- MIGRATIONS
--
INSERT INTO public.permissions (path, label, icon) VALUES
    ('/dashboard', 'Dashboard', 'LayoutDashboard'),
    ('/dashboard/agenda', 'Agenda', 'Calendar'),
    ('/dashboard/profesionales', 'Profesionales', 'Users'),
    ('/dashboard/servicios', 'Servicios', 'Scissors'),
    ('/dashboard/caja', 'Caja', 'Banknote'),
    ('/dashboard/inventario', 'Inventario', 'Boxes'),
    ('/dashboard/usuarios', 'Usuarios', 'UserPlus'),
    ('/dashboard/negocios', 'Negocios', 'Store'),
    ('/dashboard/configuracion', 'Configuración', 'Settings');

-- Insertar rol Super Admin
INSERT INTO public.roles (id, name, establishment_id) VALUES ('1a91737e-6979-450f-ada0-09355694383e', 'Super Admin', '1a91737e-6979-450f-ada0-09355694383e');
-- Asignar todos los permisos al Super Admin
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT '1a91737e-6979-450f-ada0-09355694383e', id FROM public.permissions;


