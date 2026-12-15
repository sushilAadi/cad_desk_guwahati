"use server"

import { revalidatePath } from "next/cache"

import { FLAGS, NUMBERS, type FlagKey, type NumberKey } from "@/lib/flags"
import { getSupabaseAuth, isAdminEmail } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"

export async function setFlag(key: FlagKey, enabled: boolean) {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdminEmail(user?.email)) throw new Error("Not allowed")
  if (!(key in FLAGS)) throw new Error("Unknown setting")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  const { error } = await db.from("site_flags").upsert({ key, enabled: !!enabled, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
  revalidatePath("/", "layout") // course pages are cached; show the change straight away
}

export async function setNumber(key: NumberKey, value: number) {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdminEmail(user?.email)) throw new Error("Not allowed")
  const n = NUMBERS[key]
  if (!n) throw new Error("Unknown setting")
  const v = Math.round(Number(value))
  if (!(v >= n.min && v <= n.max)) throw new Error(`Pick a number from ${n.min} to ${n.max}`)
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  const { error } = await db.from("site_settings").upsert({ key, value: v, updated_at: new Date().toISOString() })
  if (error) throw new Error(error.message)
  revalidatePath("/admin", "layout")
}
