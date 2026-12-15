// Only these Google accounts may open /admin. Used by proxy.ts and the server checks.
export const ADMIN_EMAILS = ["neeedassociates@gmail.com", "sushiluidev@gmail.com"]

type AuthUser = { email?: string | null; app_metadata?: { providers?: string[] } } | null | undefined

/** Admin = one of the emails above AND signed in with Google, so an email/password or anonymous account with the same address never counts. */
export function isAdmin(user: AuthUser) {
  const email = user?.email?.toLowerCase()
  return !!email && ADMIN_EMAILS.includes(email) && !!user?.app_metadata?.providers?.includes("google")
}
