-- Este script crea la tabla para los miembros del equipo (team_members)
-- y define la estructura y las políticas de seguridad a nivel de fila (RLS) para un entorno multi-inquilino en Supabase.

-- 1. Crear un ENUM para las funciones de los miembros del equipo.
-- Usar un ENUM es más robusto que un string de texto libre.
-- Los valores son identificadores; la UI se encargará de mostrarlos en formato legible.
CREATE TYPE public.member_function_enum AS ENUM (
    'PROFESIONAL_SERVICIOS',
    'PERSONAL_ADMINISTRATIVO'
);

-- 2. Crear la tabla team_members
CREATE TABLE public.team_members (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    first_name character varying NOT NULL,
    last_name character varying NOT NULL,
    email character varying,
    phone character varying,
    member_function public.member_function_enum NOT NULL,
    user_id uuid,
    establishment_id uuid NOT NULL,
    CONSTRAINT team_members_pkey PRIMARY KEY (id),
    CONSTRAINT team_members_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES establishments (id) ON DELETE CASCADE,
    CONSTRAINT team_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) TABLESPACE pg_default;

-- 3. Habilitar Row Level Security (RLS) en la tabla
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 4. Crear políticas de RLS
-- Política para permitir a los usuarios LEER los miembros de su propio establecimiento.
CREATE POLICY "Allow users to read members from their own establishment"
ON public.team_members
FOR SELECT
USING (
    (establishment_id IN (SELECT establishment_id FROM users WHERE id = auth.uid()))
);

-- Política para permitir a los usuarios CREAR miembros en su propio establecimiento.
-- El `with check` asegura que no se pueda insertar un miembro en un establecimiento ajeno.
CREATE POLICY "Allow users to insert members into their own establishment"
ON public.team_members
FOR INSERT
WITH CHECK (
    (establishment_id IN (SELECT establishment_id FROM users WHERE id = auth.uid()))
);

-- Política para permitir a los usuarios ACTUALIZAR miembros de su propio establecimiento.
CREATE POLICY "Allow users to update members in their own establishment"
ON public.team_members
FOR UPDATE
USING (
    (establishment_id IN (SELECT establishment_id FROM users WHERE id = auth.uid()))
)
WITH CHECK (
    (establishment_id IN (SELECT establishment_id FROM users WHERE id = auth.uid()))
);

-- Política para permitir a los usuarios ELIMINAR miembros de su propio establecimiento.
CREATE POLICY "Allow users to delete members from their own establishment"
ON public.team_members
FOR DELETE
USING (
    (establishment_id IN (SELECT establishment_id FROM users WHERE id = auth.uid()))
);
