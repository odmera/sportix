-- Script para configurar tipos y tabla de jugadores en Supabase

-- 1. Crear tipos ENUM para consistencia de datos
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'document_type_enum') THEN
        CREATE TYPE document_type_enum AS ENUM ('Cédula', 'Pasaporte', 'Tarjeta Identidad');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'player_position_enum') THEN
        CREATE TYPE player_position_enum AS ENUM (
            'Portero', 
            'Defensa', 
            'Lateral', 
            'Mediocentro', 
            'Volante Mixto', 
            'Volante Creación', 
            'Extremo', 
            'Delantero'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'player_status_enum') THEN
        CREATE TYPE player_status_enum AS ENUM ('Activo', 'Lesionado', 'Suspendido');
    END IF;
END $$;

-- 2. Crear tabla de jugadores si no existe
CREATE TABLE IF NOT EXISTS public.players (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    doc_type document_type_enum NOT NULL,
    doc_num TEXT NOT NULL,
    birth_date DATE,
    height NUMERIC(5,2),
    weight NUMERIC(5,2),
    position player_position_enum NOT NULL DEFAULT 'Mediocentro',
    position_secondary player_position_enum,
    status player_status_enum NOT NULL DEFAULT 'Activo',
    enabled BOOLEAN NOT NULL DEFAULT true,
    photo_url TEXT,
    club_id UUID NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(club_id, doc_num) -- Evita duplicados dentro del mismo club
);

-- 3. Habilitar RLS (Row Level Security)
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

-- 4. Crear Políticas de Seguridad
CREATE POLICY "Usuarios pueden ver jugadores de su propio club" 
ON public.players FOR SELECT 
USING (club_id IN (SELECT club_id FROM public.team_users WHERE id = auth.uid()));

CREATE POLICY "Administradores pueden gestionar jugadores de su propio club" 
ON public.players FOR ALL 
USING (club_id IN (SELECT club_id FROM public.team_users WHERE id = auth.uid()));

-- 5. Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_players_updated_at
BEFORE UPDATE ON public.players
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();
