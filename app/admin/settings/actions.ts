"use server"

import { revalidatePath } from "next/cache"

import { FLAGS, type FlagKey } from "@/lib/flags"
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
