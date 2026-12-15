"use server"

import { revalidatePath } from "next/cache"

import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types"
import { getNumber } from "@/lib/flags"
import { nextClassReminder } from "@/lib/reminders"
import { followUpAfterStatus } from "@/lib/followup"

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

async function update(id: string, patch: Record<string, unknown>) {
  const db = await admin()
  const { error } = await db.from("enquiries").update(patch).eq("id", id)
  if (error) throw new Error(error.message)
  revalidatePath("/admin/leads")
  revalidatePath("/admin/reminders")
  revalidatePath("/admin")
}

export async function setStatus(id: string, status: LeadStatus) {
  if (!LEAD_STATUSES.includes(status)) throw new Error("Unknown status")
  const db = await admin()
  const { data: lead } = await db.from("enquiries").select("follow_up_on").eq("id", id).single()
  const next = followUpAfterStatus(status, lead?.follow_up_on ?? null)
  await update(id, next === undefined ? { status } : { status, follow_up_on: next })
}

/** Next call date (yyyy-mm-dd), or empty to clear it. */
export async function setFollowUp(id: string, day: string) {
  if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Pick a date")
  await update(id, { follow_up_on: day || null })
}

/** Stamps the last call / WhatsApp the admin opened for this lead. */
export async function touchContact(id: string, kind: "call" | "message") {
  await update(id, kind === "call" ? { called_at: new Date().toISOString() } : { messaged_at: new Date().toISOString() })
}

/** Old lead got the one "new batch" message. */
export async function markRecontacted(id: string) {
  await update(id, { recontacted_at: new Date().toISOString() })
  revalidatePath("/admin/old-leads")
}

export async function setNote(id: string, note: string) {
  await update(id, { admin_note: note.trim().slice(0, 2000) || null })
}

/** Pending fee for an enrolled student. amount 0 / empty clears it. */
export async function setFee(id: string, amount: number, remindOn: string) {
  const fee = Math.round(Number(amount))
  if (!fee || fee < 0) return update(id, { fee_due: null, fee_remind_on: null })
  if (fee > 10_000_000 || !/^\d{4}-\d{2}-\d{2}$/.test(remindOn)) throw new Error("Check the amount and date")
  await update(id, { fee_due: fee, fee_remind_on: remindOn })
}

/** Stamps a reminder the admin just opened in WhatsApp. Only for enrolled students; class reminders respect the gap. */
export async function recordReminder(id: string, kind: "class" | "fee") {
  const db = await admin()
  const { data: lead } = await db.from("enquiries").select("status, class_reminded_at, fee_due, class_reminder_count, fee_reminder_count").eq("id", id).single()
  if (!lead) throw new Error("Lead not found")
  if (kind === "fee" && !lead.fee_due) throw new Error("No pending fee")
  if (kind === "class" && lead.status !== "Enrolled") throw new Error("Only for enrolled students")
  if (kind === "class" && nextClassReminder(lead.class_reminded_at, await getNumber("class_reminder_gap_days"))) throw new Error("Too soon for another reminder")
  const now = new Date().toISOString()
  await update(id, kind === "class" ? { class_reminded_at: now, class_reminder_count: lead.class_reminder_count + 1 } : { fee_reminded_at: now, fee_reminder_count: lead.fee_reminder_count + 1 })
}

/** Admin got the whole pending fee: clear it and keep when and how much. */
export async function markFeePaid(id: string) {
  const db = await admin()
  const { data: lead } = await db.from("enquiries").select("fee_due, course").eq("id", id).single()
  if (!lead?.fee_due) throw new Error("No pending fee")
  const paidAt = new Date().toISOString()
  // Money record kept for tax after the student's data is deleted (no name or phone).
  const { error } = await db.from("fee_records").insert({ source: "course_fee", course: lead.course, amount: lead.fee_due, paid_at: paidAt })
  if (error) throw new Error(error.message)
  await update(id, { fee_due: null, fee_remind_on: null, fee_paid_at: paidAt, fee_paid_amount: lead.fee_due })
}
