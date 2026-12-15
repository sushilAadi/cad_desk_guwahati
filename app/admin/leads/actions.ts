"use server"

import { revalidatePath } from "next/cache"

import { getSupabaseAuth, isAdminEmail } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types"

async function admin() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdminEmail(user?.email)) throw new Error("Not allowed")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  return db
}

async function update(id: string, patch: Record<string, unknown>) {
  const db = await admin()
  const { error } = await db.from("enquiries").update(patch).eq("id", id)
  if (error) throw new Error(error.message)
  revalidatePath("/admin/leads")
  revalidatePath("/admin")
}

export async function setStatus(id: string, status: LeadStatus) {
  if (!LEAD_STATUSES.includes(status)) throw new Error("Unknown status")
  await update(id, { status })
}

/** Ticks "Called" / "Messaged" with the current time, or clears it. */
export async function setContacted(id: string, kind: "called" | "messaged", done: boolean) {
  await update(id, { [`${kind}_at`]: done ? new Date().toISOString() : null })
}

export async function setNote(id: string, note: string) {
  await update(id, { admin_note: note.trim().slice(0, 2000) || null })
}
