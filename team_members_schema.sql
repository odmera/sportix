-- SQL-Script para crear la tabla team_members y configurar la seguridad a nivel de fila (RLS) en Supabase.

-- 1. Creación de la tabla team_members
-- Esta tabla almacenará la información de todos los miembros del equipo (profesionales y personal).

CREATE TABLE public.team_members (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    first_name character varying NOT NULL,
    last_name character varying NOT NULL,
    email character varying NOT NULL,
    phone character varying,
    member_function character varying NOT NULL, -- Ej: 'Profesional de Servicios', 'Personal Administrativo'
    user_id uuid, -- Opcional: Enlace a la tabla 'users' si tiene acceso al sistema
    establishment_id uuid NOT NULL, -- Enlace al establecimiento al que pertenece
    CONSTRAINT team_members_pkey PRIMARY KEY (id),
    CONSTRAINT team_members_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES establishments(id) ON DELETE CASCADE,
    CONSTRAINT team_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Comentarios sobre las columnas:
-- id: Identificador único para cada miembro.
-- created_at: Fecha de creación del registro.
-- first_name, last_name, email, phone: Información de contacto del miembro.
-- member_function: Describe el rol general del miembro dentro del negocio.
-- user_id: Si el miembro tiene credenciales para iniciar sesión, este campo lo vincula con su registro en la tabla 'users'. Es opcional.
-- establishment_id: Vincula al miembro con el establecimiento correcto, crucial para la arquitectura multi-inquilino.

-- 2. Habilitar la Seguridad a Nivel de Fila (RLS)
-- Es una medida de seguridad CRÍTICA para asegurar que los usuarios solo puedan ver datos de su propio establecimiento.
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 3. Crear Políticas de RLS
-- Estas políticas definen quién puede acceder o modificar los datos.

-- Política para permitir al propietario del establecimiento ver a los miembros de su equipo.
-- Asume que tienes una función `get_my_establishment_id()` que devuelve el ID del establecimiento del usuario autenticado.
-- Si no la tienes, puedes crearla o ajustar la lógica aquí.

CREATE POLICY "Allow owner to read their own team members"
ON public.team_members
FOR SELECT
USING (establishment_id = (
    -- Esta subconsulta busca el ID del establecimiento del usuario actual.
    -- Se asume que en la tabla `users` tienes una fila por cada usuario con su `establishment_id`.
    SELECT establishment_id FROM public.users WHERE id = auth.uid()
));

-- Política para permitir al propietario del establecimiento crear nuevos miembros.
CREATE POLICY "Allow owner to insert new team members for their establishment"
ON public.team_members
FOR INSERT
WITH CHECK (establishment_id = (
    SELECT establishment_id FROM public.users WHERE id = auth.uid()
));

-- Política para permitir al propietario del establecimiento actualizar a sus miembros.
CREATE POLICY "Allow owner to update their own team members"
ON public.team_members
FOR UPDATE
USING (establishment_id = (
    SELECT establishment_id FROM public.users WHERE id = auth.uid()
));

-- Política para permitir al propietario del establecimiento eliminar a sus miembros.
CREATE POLICY "Allow owner to delete their own team members"
ON public.team_members
FOR DELETE
USING (establishment_id = (
    SELECT establishment_id FROM public.users WHERE id = auth.uid()
));

-- Nota final: Este script es un punto de partida. Dependiendo de tu lógica de negocio,
-- podrías necesitar políticas más granulares (por ej., permitir que un "Gerente" también vea los datos, etc.).
