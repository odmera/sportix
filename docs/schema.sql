-- Tabla para almacenar los establecimientos
CREATE TABLE IF NOT EXISTS public.establishments (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL,
    name text NOT NULL,
    address text,
    slogan text,
    description text,
    owner_first_name text,
    owner_last_name text,
    owner_identification text,
    owner_phone text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    logo_url text,
    CONSTRAINT establishments_pkey PRIMARY KEY (id),
    CONSTRAINT establishments_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated inserts" ON public.establishments
  FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow individual read access" ON public.establishments
  FOR SELECT USING (auth.uid() = owner_id);

CREATE POLICY "Allow individual update access" ON public.establishments
  FOR UPDATE USING (auth.uid() = owner_id);


-- Tabla para almacenar los roles
CREATE TABLE IF NOT EXISTS public.roles (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL,
    permissions text[],
    establishment_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT roles_pkey PRIMARY KEY (id),
    CONSTRAINT roles_establishment_id_fkey FOREIGN KEY (establishment_id) REFERENCES public.establishments(id) ON DELETE CASCADE
);

ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow owners to manage their roles" ON public.roles
  FOR ALL USING (
    (establishment_id IN (
      SELECT e.id FROM public.establishments e WHERE e.owner_id = auth.uid()
    ))
  );

