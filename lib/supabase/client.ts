import { createClient } from "@supabase/supabase-js";

/**
 * Creates a browser-safe Supabase client.
 * Note that RLS will restrict queries on this client unless authenticated JWT elements are set.
 * Generally, Server Actions and Server Components should be preferred for data fetching.
 */
export function createBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
