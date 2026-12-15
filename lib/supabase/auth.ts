import "server-only"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export { isAdminEmail } from "@/lib/admin-emails"

// Cookie-based Supabase client for login sessions (uses the public key, not
// the service role key).
export async function getSupabaseAuth() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Called from a Server Component: cookies are read-only there; proxy.ts refreshes them.
          }
        },
      },
    }
  )
}
