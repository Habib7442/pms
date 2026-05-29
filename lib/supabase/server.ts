import { createClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";

/**
 * Creates a server-side Supabase client authenticated as the logged-in Clerk user.
 * This client respects Postgres Row Level Security (RLS) policies based on the user's role.
 */
export async function createUserClient() {
  const { getToken } = await auth();
  const token = await getToken();

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    }
  );
}

/**
 * Creates a server-side Supabase client using the service role key.
 * WARNING: This client bypasses all Row Level Security (RLS) policies.
 * Use strictly server-side for admin tasks, audit logging, and data synchronization.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
