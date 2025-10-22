
import { createClient } from '@supabase/supabase-js'

// This client is intended for server-side use ONLY.
// It uses the Supabase service role key, which has full admin privileges.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

    