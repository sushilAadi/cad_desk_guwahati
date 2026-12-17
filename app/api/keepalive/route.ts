import { NextRequest, NextResponse } from "next/server"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { getFlags } from "@/lib/flags"
import { runCleanup } from "@/lib/cleanup"
import { syncGoogleReviews } from "@/lib/google-places"

// Called twice a day by Vercel Cron (see vercel.json) so the free Supabase
// project never sits idle for 7 days and gets paused. Reads one id only.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 })
  }

  const supabase = getSupabaseAdmin()
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "supabase not configured" }, { status: 500 })
  }

  const { error } = await supabase.from("courses_v2").select("id").limit(1)
  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  // Morning run also does the data cleanup (deletes only when the admin setting is on).
  if (req.nextUrl.searchParams.get("t") === "am") {
    // new Google reviews wait in Admin > Reviews; a Google hiccup must not stop the cleanup
    const google = await syncGoogleReviews().catch((e) => (console.error("[google reviews]", e instanceof Error ? e.message : e), "failed"))
    try {
      const cleanup = await runCleanup((await getFlags()).auto_cleanup)
      return NextResponse.json({ ok: true, cleanup, google })
    } catch (e) {
      console.error("[cleanup]", e instanceof Error ? e.message : e)
      return NextResponse.json({ ok: true, cleanup: "failed", google })
    }
  }

  return NextResponse.json({ ok: true })
}
