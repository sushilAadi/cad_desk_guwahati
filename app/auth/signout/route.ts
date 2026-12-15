import { NextRequest, NextResponse } from "next/server"

import { getSupabaseAuth } from "@/lib/supabase/auth"

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseAuth()
  await supabase.auth.signOut()
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 })
}
