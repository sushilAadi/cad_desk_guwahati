import { NextRequest, NextResponse } from "next/server"

import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"

// Google sends the user back here after sign-in.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")
  const supabase = await getSupabaseAuth()

  if (code) {
    const { data } = await supabase.auth.exchangeCodeForSession(code)
    if (isAdmin(data.user)) {
      return NextResponse.redirect(new URL("/admin", req.url))
    }
    await supabase.auth.signOut()
  }

  return NextResponse.redirect(new URL("/login?error=not-allowed", req.url))
}
