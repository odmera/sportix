-- Best practice for multi-tenancy is to use ENUM types for fixed sets of values
-- that are not specific to any one tenant. This is more efficient than a separate table.

-- 1. Create the ENUM type for member functions
CREATE TYPE public.member_function_type AS ENUM (
    'Profesional de Servicios',
    'Personal Administrativo'
);

-- 2. Create the team_members table
CREATE TABLE public.team_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    first_name character varying NOT NULL,
    last_name character varying NOT NULL,
    email character varying NOT NULL,
    phone character varying,
    
    -- Use the ENUM type for the member_function column
    member_function public.member_function_type NOT NULL,

    -- Foreign key to the users table (for members who can log in)
    -- This is optional, so it can be NULL.
    user_id uuid,

    -- Foreign key to the establishments table to enforce multi-tenancy
    establishment_id uuid NOT NULL,

    CONSTRAINT team_members_pkey PRIMARY KEY (id),
    
    -- Link to the establishment this member belongs to
    CONSTRAINT team_members_establishment_id_fkey FOREIGN KEY (establishment_id)
        REFERENCES public.establishments(id) ON DELETE CASCADE,

    -- Optional: Link to the auth user if this member has login credentials
    CONSTRAINT team_members_user_id_fkey FOREIGN KEY (user_id)
        REFERENCES auth.users(id) ON DELETE SET NULL
);

-- 3. Add comments to the table and columns for clarity
COMMENT ON TABLE public.team_members IS 'Stores team members (barbers, staff) for each establishment.';
COMMENT ON COLUMN public.team_members.member_function IS 'The function or role of the team member within the establishment.';
COMMENT ON COLUMN public.team_members.user_id IS 'If this member can log in, this links to their user account.';
COMMENT ON COLUMN public.team_members.establishment_id IS 'The establishment this team member belongs to.';

-- 4. Enable Row Level Security (RLS) on the table
-- This is crucial for multi-tenancy to ensure users can only access their own data.
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 5. Create a policy to allow users to see team members of their own establishment.
-- This is a basic policy. You might need more granular policies, for example,
-- allowing only admins to see all members, while regular users see none.
CREATE POLICY "Users can view members of their own establishment"
    ON public.team_members FOR SELECT
    USING (
        establishment_id = (
            SELECT establishment_id FROM public.users WHERE id = auth.uid()
        )
    );

-- Example of how to add a new function type in the future (if needed)
-- ALTER TYPE public.member_function_type ADD VALUE 'Nuevo Rol';
