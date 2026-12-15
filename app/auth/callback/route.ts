import { NextRequest, NextResponse } from "next/server"

import { getSupabaseAuth, isAdminEmail } from "@/lib/supabase/auth"

// Google sends the user back here after sign-in.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")
  const supabase = await getSupabaseAuth()

  if (code) {
    const { data } = await supabase.auth.exchangeCodeForSession(code)
    if (isAdminEmail(data.user?.email)) {
      return NextResponse.redirect(new URL("/admin", req.url))
    }
    await supabase.auth.signOut()
  }

  return NextResponse.redirect(new URL("/login?error=not-allowed", req.url))
}
