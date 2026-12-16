"use server"

import { revalidatePath, updateTag } from "next/cache"
import { COURSES_TAG } from "@/lib/public-courses"

import { FLAGS, NUMBERS, type FlagKey, type NumberKey } from "@/lib/flags"
import { indianMobile } from "@/lib/lead-alert"
import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"

export async function setFlag(key: FlagKey, enabled: boolean) {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  if (!(key in FLAGS)) throw new Error("Unknown setting")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  const { error } = await db.from("site_flags").upsert({ key, enabled: !!enabled, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
  revalidatePath("/", "layout") // course pages are cached; show the change straight away
}

export async function setNumber(key: NumberKey, value: number | string) {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  const n = NUMBERS[key]
  if (!n) throw new Error("Unknown setting")
  let v = Math.round(Number(value))
  if ("phone" in n) {
    // phone settings: 10-digit mobile, stored as 91XXXXXXXXXX; empty clears it (0 = no alerts)
    const m = String(value).trim() ? indianMobile(String(value)) : null
    if (String(value).trim() && !m) throw new Error("Enter a 10-digit mobile number, for example 99999 00000")
    v = m ? Number(`91${m}`) : 0
  } else if (!(v >= n.min && v <= n.max)) throw new Error(`Pick a number from ${n.min} to ${n.max}`)
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  const { error } = await db.from("site_settings").upsert({ key, value: v, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
  revalidatePath("/admin", "layout")
}

/** After editing courses in Supabase: drop the cached course list so the site, bot and forms show the change now. */
export async function refreshCourses() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  updateTag(COURSES_TAG)
  revalidatePath("/", "layout")
}
