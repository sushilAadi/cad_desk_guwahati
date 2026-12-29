"use server"

import { revalidatePath } from "next/cache"

import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES, type LeadStatus } from "@/lib/types"
import { getNumber } from "@/lib/flags"
import { rewardState } from "@/lib/referral"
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
  await update(id, {
    status,
    ...(next === undefined ? {} : { follow_up_on: next }),
    ...(status === "Join Later" ? { called_at: new Date().toISOString() } : {}),
  })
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

/**
 * Pending fee for an enrolled student. amount 0 / empty clears it.
 * courseFee: this student's total fee (after any referral discount), so Total / Paid / Pending can be shown. The referrer's reward is worked out here,
 * from the reward % in Settings, and is locked once the reward has been given.
 */
export async function setFee(id: string, amount: number | null, remindOn: string, courseFee?: number) {
  // referred lead: an empty box must not count as "fully paid" (it would unlock the reward)
  if (courseFee !== undefined && amount === null) throw new Error("Type what is still to pay, or 0 if paid in full")
  const fee = Math.round(Number(amount)) || 0
  if (fee < 0 || fee > 10_000_000 || (fee && !/^\d{4}-\d{2}-\d{2}$/.test(remindOn))) throw new Error("Check the amount and date")
  const patch: Record<string, unknown> = fee ? { fee_due: fee, fee_remind_on: remindOn } : { fee_due: null, fee_remind_on: null }
  if (courseFee !== undefined) {
    const cf = Math.round(Number(courseFee))
    if (!(cf > 0 && cf <= 10_000_000)) throw new Error("Enter the course fee")
    if (fee > cf) throw new Error("Pending fee can't be more than the course fee")
    const db = await admin()
    const { data: lead } = await db.from("enquiries").select("referred_by, reward_given_at").eq("id", id).single()
    // this student's own fee only (the course price in the catalogue never changes here); locked once a referral reward is given
    if (!lead?.reward_given_at) patch.course_fee = cf
    if (lead?.referred_by && !lead.reward_given_at) {
      patch.referral_reward = Math.round((cf * (await getNumber("referrer_reward_percent"))) / 100)
    }
  }
  await update(id, patch)
}

/** Referrer's reward handed over at the centre. Every rule is checked again here, so a stale page can't give it twice. */
export async function markRewardGiven(id: string) {
  const db = await admin()
  const { data: lead } = await db.from("enquiries").select("phone, status, course_fee, fee_due, referral_reward, reward_given_at, referred_by").eq("id", id).single()
  if (!lead?.referred_by) throw new Error("This lead was not referred")
  const { data: referrer } = await db.from("students").select("status").eq("id", lead.referred_by).maybeSingle()
  if (!referrer || referrer.status === "blocked") throw new Error("The student who referred is blocked or deleted")
  // one reward per friend: no other enquiry from the same number already got one
  const [{ count: samePhone }, { count: given }, cap] = await Promise.all([
    db.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", lead.phone).not("reward_given_at", "is", null),
    db.from("enquiries").select("id", { count: "exact", head: true }).eq("referred_by", lead.referred_by).not("reward_given_at", "is", null),
    getNumber("referral_max_friends"),
  ])
  if (samePhone) throw new Error("A reward was already given for this friend")
  // ponytail: count-then-update, so two different friends marked at the same second could pass the limit by one; fine for one office
  const state = rewardState(lead, given ?? 0, cap)
  if (state.kind !== "ready") throw new Error("Reward is not ready yet")
  // only if still not given (two admins tapping at once)
  const { data: done, error } = await db.from("enquiries").update({ reward_given_at: new Date().toISOString() }).eq("id", id).is("reward_given_at", null).select("id")
  if (error?.code === "23505") throw new Error("A reward was already given for this friend") // unique index: one per phone
  if (error) throw new Error(error.message)
  if (!done?.length) throw new Error("Already marked as given")
  revalidatePath("/admin/leads")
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

/** Courses the student actually joined. Empty list clears it. */
export async function setEnrolledCourses(id: string, names: string[]) {
  const clean = [...new Set(names.map((n) => n.trim().slice(0, 120)).filter(Boolean))].slice(0, 30)
  await update(id, { enrolled_courses: clean.length ? clean : null })
}

export async function deleteLead(id: string) {
  const db = await admin()
  const { error } = await db.from("enquiries").delete().eq("id", id)
  if (error) throw new Error(error.message)
  revalidatePath("/admin", "layout")
}
