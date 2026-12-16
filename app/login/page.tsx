import type { Metadata } from "next"
import { LookDefault } from "@/components/nav/look-default"
import { headers } from "next/headers"
import { redirect } from "next/navigation"

import { Button } from "@/components/ui/button"
import { getSupabaseAuth } from "@/lib/supabase/auth"

export const metadata: Metadata = {
  title: "Admin login | CAD Desk Guwahati",
  robots: { index: false },
}

async function signInWithGoogle() {
  "use server"
  const h = await headers()
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`
  const supabase = await getSupabaseAuth()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  })
  if (error || !data.url) redirect("/login?error=google")
  redirect(data.url)
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <LookDefault />
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-xl border p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">Admin login</h1>
          <p className="text-muted-foreground text-sm">CAD Desk Guwahati admin panel</p>
        </div>

        {error ? (
          <p className="text-destructive text-sm">
            {error === "not-allowed"
              ? "This Google account does not have admin access."
              : "Google sign-in failed. Please try again."}
          </p>
        ) : null}

        <form action={signInWithGoogle}>
          <Button type="submit" className="w-full" size="lg">
            <GoogleIcon />
            Continue with Google
          </Button>
        </form>
      </div>
    </main>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  )
}
