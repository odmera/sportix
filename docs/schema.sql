-- Create the establishments table
CREATE TABLE public.establishments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  address text NULL,
  slogan text NULL,
  description text NULL,
  logo_url text NULL,
  category text NULL,
  owner_first_name text NULL,
  owner_last_name text NULL,
  owner_identification text NULL,
  owner_phone text NULL,
  is_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT establishments_pkey PRIMARY KEY (id),
  CONSTRAINT establishments_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE
);

-- Enable Row Level Security
ALTER TABLE public.establishments ENABLE ROW LEVEL SECURITY;

-- Add a policy to allow users to see their own establishment
CREATE POLICY "Enable read access for owner"
ON public.establishments
AS PERMISSIVE FOR SELECT
TO authenticated
USING (auth.uid() = owner_id);

-- Add a policy to allow users to update their own establishment
CREATE POLICY "Enable update for owner"
ON public.establishments
AS PERMISSIVE FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);
