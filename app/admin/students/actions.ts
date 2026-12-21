"use server"

import { revalidatePath } from "next/cache"

import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { newPinLink } from "@/lib/student"

async function admin() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  return db
}

const ALLOWED = {
  internship: ["none", "requested", "doing", "done_requested", "done"],
  job: ["none", "requested", "yes", "no"],
  is_external: [true, false],
  status: ["active", "blocked"],
} as const

export async function setStudent(id: string, key: keyof typeof ALLOWED, value: string | boolean) {
  if (!(ALLOWED[key] as readonly (string | boolean)[]).includes(value)) throw new Error("Not allowed")
  const db = await admin()
  const { error } = await db.from("students").update({ [key]: value, updated_at: new Date().toISOString() }).eq("id", id)
  if (error) throw new Error(error.message)
  revalidatePath("/admin", "layout")
  revalidatePath("/hire") // approvals/blocks show on the public hire page straight away
}

/** Fresh set-PIN link; the admin sends it from the 86382 70013 WhatsApp app. Returns a wa.me link. */
export async function pinLinkMessage(id: string) {
  const db = await admin()
  const { data: s } = await db.from("students").select("phone, name").eq("id", id).single()
  if (!s) throw new Error("Student not found")
  const link = await newPinLink(id)
  const text = `Hi ${s.name}, tap this link to set your CAD Desk student PIN (works once, for 30 minutes):\n${link}`
  return `https://wa.me/${s.phone}?text=${encodeURIComponent(text)}`
}

/** Same steps as lib/cleanup deletePerson for the student part; leads stay. */
export async function deleteStudent(id: string) {
  const db = await admin()
  await db.from("reviews").delete().eq("student_id", id).neq("status", "approved")
  await db.storage.from("student-photos").remove([`${id}.webp`, `${id}.jpg`])
  const { error } = await db.from("students").delete().eq("id", id)
  if (error) throw new Error(error.message)
  revalidatePath("/admin", "layout")
  revalidatePath("/hire")
}
