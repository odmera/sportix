-- Script para crear la tabla de establecimientos (negocios) en Supabase

CREATE TABLE IF NOT EXISTS public.establishments (
  -- General Info
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  description TEXT,
  slogan TEXT,
  image_url TEXT,
  category TEXT,
  is_enabled BOOLEAN DEFAULT TRUE NOT NULL,

  -- Owner Info (Relacionado con la tabla de usuarios de Supabase Auth)
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_first_name TEXT,
  owner_last_name TEXT,
  owner_identification TEXT,
  owner_phone TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Comentarios sobre las columnas para mayor claridad
COMMENT ON TABLE public.establishments IS 'Tabla para almacenar información sobre los negocios o establecimientos registrados en la plataforma.';
COMMENT ON COLUMN public.establishments.id IS 'Identificador único para cada establecimiento.';
COMMENT ON COLUMN public.establishments.name IS 'Nombre comercial del establecimiento.';
COMMENT ON COLUMN public.establishments.address IS 'Dirección física del establecimiento.';
COMMENT ON COLUMN public.establishments.description IS 'Descripción detallada del negocio.';
COMMENT ON COLUMN public.establishments.slogan IS 'Slogan o lema del negocio.';
COMMENT ON COLUMN public.establishments.image_url IS 'URL del logo o imagen principal del establecimiento.';
COMMENT ON COLUMN public.establishments.category IS 'Categoría del negocio (ej: Barbería, Salón de Belleza, etc.).';
COMMENT ON COLUMN public.establishments.is_enabled IS 'Indica si el establecimiento está activo en la plataforma.';
COMMENT ON COLUMN public.establishments.owner_id IS 'Referencia al usuario propietario en la tabla auth.users de Supabase.';
COMMENT ON COLUMN public.establishments.owner_first_name IS 'Nombres del propietario.';
COMMENT ON COLUMN public.establishments.owner_last_name IS 'Apellidos del propietario.';
COMMENT ON COLUMN public.establishments.owner_identification IS 'Cédula o RUC del propietario.';
COMMENT ON COLUMN public.establishsments.owner_phone IS 'Teléfono de contacto del propietario.';
COMMENT ON COLUMN public.establishments.created_at IS 'Fecha y hora de creación del registro.';
COMMENT ON COLUMN public.establishments.updated_at IS 'Fecha y hora de la última actualización del registro.';

-- Habilitar Row Level Security (RLS) en la tabla
-- Es una buena práctica de seguridad habilitar RLS desde el principio.
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;

-- Política de ejemplo: Permitir a los usuarios leer todos los establecimientos si están autenticados.
-- DEBES AJUSTAR ESTAS POLÍTICAS SEGÚN TUS NECESIDADES DE SEGURIDAD.
CREATE POLICY "Allow authenticated users to read establishments"
ON public.establishments
FOR SELECT
USING (auth.role() = 'authenticated');

-- Política de ejemplo: Permitir a un usuario insertar un nuevo establecimiento si es su propio registro (owner_id coincide con su UID).
CREATE POLICY "Allow owner to insert their own establishment"
ON public.establishments
FOR INSERT
WITH CHECK (auth.uid() = owner_id);

-- Política de ejemplo: Permitir al propietario actualizar su propio establecimiento.
CREATE POLICY "Allow owner to update their own establishment"
ON public.establishments
FOR UPDATE
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

-- Función para actualizar el timestamp 'updated_at' automáticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger que ejecuta la función antes de cada actualización en la tabla 'establishments'
CREATE TRIGGER on_establishments_updated
BEFORE UPDATE ON public.establishments
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();
