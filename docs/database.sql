
-- --- SUPABASE DDL SCRIPT PARA GESTIÓN DE CLUBES Y EQUIPOS ---

-- 1. Tabla de Clubes (antes establishments)
CREATE TABLE IF NOT EXISTS public.establishments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    short_name TEXT,
    address TEXT,
    slogan TEXT,
    description TEXT,
    logo_url TEXT,
    primary_color TEXT DEFAULT '180 100% 25.1%',
    accent_color TEXT DEFAULT '45 80.5% 42.9%',
    user_id UUID REFERENCES auth.users(id), -- Owner original
    owner_phone TEXT,
    owner_identification TEXT,
    owner_first_name TEXT,
    owner_last_name TEXT,
    is_active BOOLEAN DEFAULT true,
    foundation_year INTEGER,
    instagram_url TEXT,
    facebook_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Tabla de Equipos
CREATE TABLE IF NOT EXISTS public.teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT, -- Masculino, Femenino, Mixto
    level TEXT, -- Amateur, Semiprofesional, Profesional
    age_category TEXT, -- Libre, Sub-20, Sub-17, +30, etc.
    identity_color TEXT,
    logo_url TEXT,
    establishment_id UUID NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Tabla de Roles
CREATE TABLE IF NOT EXISTS public.roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    establishment_id UUID NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Tabla de Permisos (Maestra)
CREATE TABLE IF NOT EXISTS public.permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    path TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Tabla de Relación Rol-Permiso
CREATE TABLE IF NOT EXISTS public.role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    UNIQUE(role_id, permission_id)
);

-- 6. Tabla de Usuarios vinculados a Clubes (Perfil Público)
CREATE TABLE IF NOT EXISTS public.team_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    establishment_id UUID NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
    role_id UUID REFERENCES public.roles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Tabla de Miembros del Equipo (Ficha técnica/administrativa)
CREATE TABLE IF NOT EXISTS public.team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    member_function TEXT NOT NULL, -- PROFESIONAL_SERVICIOS, PERSONAL_ADMINISTRATIVO
    establishment_id UUID NOT NULL REFERENCES public.establishments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- --- SEMILLAS INICIALES ---
INSERT INTO public.permissions (path, label) VALUES 
('/dashboard', 'Panel de Control'),
('/dashboard/jugadores', 'Jugadores'),
('/dashboard/partidos', 'Partidos'),
('/dashboard/convocatorias', 'Convocatorias'),
('/dashboard/canchas', 'Canchas'),
('/dashboard/ligas', 'Ligas'),
('/dashboard/rivales', 'Rivales'),
('/dashboard/configuracion', 'Configuración'),
('/dashboard/negocios', 'Administración Global (Clubes)')
ON CONFLICT (path) DO NOTHING;
