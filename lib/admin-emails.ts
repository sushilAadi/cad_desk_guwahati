// Only these Google accounts may open /admin. Used by proxy.ts and the server checks.
export const ADMIN_EMAILS = ["neeedassociates@gmail.com", "sushiluidev@gmail.com"]

export function isAdminEmail(email: string | null | undefined) {
  return !!email && ADMIN_EMAILS.includes(email.toLowerCase())
}
