
import { createClient } from '@supabase/supabase-js';

// This client is intended for server-side use ONLY.
// It uses the Supabase service role key, which has full admin privileges.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  // WARNING: Hardcoding keys is a security risk. This is for temporary testing only.
  // TODO: Replace with your actual Supabase service role key for testing.
  "TU_SUPABASE_SERVICE_ROLE_KEY_AQUI"
);
