
import { createClient } from '@supabase/supabase-js';

// This client is intended for server-side use ONLY.
// It uses the Supabase service role key, which has full admin privileges.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  // WARNING: Hardcoding keys is a security risk. This is for temporary testing only.
  // TODO: Replace with your actual Supabase service role key for testing.
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZXJjdHhwZmNza2RpZ3lzYnh1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDU0NTU1OCwiZXhwIjoyMDc2MTIxNTU4fQ.mMkYZIEgJUb23nD441htLk-MSF2Wp92rMjOFNkN5R-U"
);
