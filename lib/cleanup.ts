import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { retention, addMonths, type RetLead, type RetStudent } from "@/lib/retention"
import { seenPhoneHash } from "@/lib/referral-seen"

type Db = NonNullable<ReturnType<typeof getSupabaseAdmin>>

export type CleanupRow = { phone: string; name: string; reason: string; deleteOn: string }

/** Supabase returns at most 1000 rows per call; read in pages. */
async function all<T>(db: Db, table: string, cols: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(cols).order("id").range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) return out
  }
}

type Lead = RetLead & { phone: string | null; name: string | null }
type Stu = NonNullable<RetStudent> & { id: string; phone: string; name: string }

/** Everyone with a delete date, soonest first. Read-only. */
export async function cleanupPlan(): Promise<CleanupRow[]> {
  const db = getSupabaseAdmin()
  if (!db) return []
  const [leads, students] = await Promise.all([
    all<Lead>(db, "enquiries", "id, phone, name, request_type, status, completed_at, fee_due, created_at, updated_at"),
    all<Stu>(db, "students", "id, phone, name, internship, job, job_left_at, created_at, updated_at"),
  ])
  const byPhone = new Map<string, { leads: Lead[]; student: Stu | null }>()
  for (const l of leads) if (l.phone) (byPhone.get(l.phone) ?? byPhone.set(l.phone, { leads: [], student: null }).get(l.phone)!).leads.push(l)
  for (const s of students) (byPhone.get(s.phone) ?? byPhone.set(s.phone, { leads: [], student: null }).get(s.phone)!).student = s

  const rows: CleanupRow[] = []
  for (const [phone, p] of byPhone) {
    const r = retention(p.leads, p.student)
    if (r.keep) continue
    rows.push({ phone, name: p.student?.name || p.leads.find((l) => l.name)?.name || "Unknown", reason: r.reason, deleteOn: r.deleteOn.toISOString() })
  }
  return rows.sort((a, b) => a.deleteOn.localeCompare(b.deleteOn))
}

/**
 * A student deletes their own account. The phone comes from their login session, never from the browser.
 * Same safety check as the cleanup: refused while a fee is pending, a course is in progress or an internship is open.
 */
export async function deleteOwnAccount(phone: string): Promise<true | string> {
  const db = getSupabaseAdmin()
  if (!db) return "Could not connect. Please try again."
  return deletePerson(db, phone, true)
}

/** One person's delete date, for their own student page. Null = kept for now. */
export async function personDeleteDate(phone: string): Promise<Date | null> {
  const db = getSupabaseAdmin()
  if (!db) return null
  const [{ data: leads }, { data: stu }] = await Promise.all([
    db.from("enquiries").select("request_type, status, completed_at, fee_due, created_at, updated_at").eq("phone", phone),
    db.from("students").select("internship, job, job_left_at, created_at, updated_at").eq("phone", phone).maybeSingle(),
  ])
  const r = retention((leads ?? []) as RetLead[], (stu ?? null) as RetStudent)
  // Only show it once a course is completed; never-joined logins see nothing.
  return !r.keep && (leads ?? []).some((l) => l.status === "Completed") ? r.deleteOn : null
}

/** People due in the next 30 days, for the admin Settings list. */
export async function cleanupUpcoming() {
  const now = Date.now()
  return (await cleanupPlan())
    .filter((r) => new Date(r.deleteOn).getTime() <= now + 30 * 86400_000)
    .map((r) => ({ ...r, dueNow: new Date(r.deleteOn).getTime() <= now }))
}

/** Delete one person's data. Approved reviews stay (no link to the account); money lines go to fee_records first. */
async function deletePerson(db: Db, phone: string, now = false): Promise<true | string> {
  // Last check right before deleting: never remove someone with a pending fee, a course in progress or an open internship.
  const [{ data: leads, error: le }, { data: stu, error: se }] = await Promise.all([
    db.from("enquiries").select("request_type, status, completed_at, fee_due, created_at, updated_at").eq("phone", phone),
    db.from("students").select("id, internship, job, job_left_at, created_at, updated_at").eq("phone", phone).maybeSingle(),
  ])
  if (le || se) throw new Error("could not re-check before deleting")
  const r = retention((leads ?? []) as RetLead[], (stu ?? null) as RetStudent)
  if (r.keep) return r.reason
  if (!now && r.deleteOn > new Date()) return "Not due yet"

  // remember (as a one-way code) that this number was a student, so it can't use a referral code as a "new" student later
  const { error: he } = await db.from("referral_seen_phones").upsert({ phone_hash: seenPhoneHash(phone) })
  if (he) throw new Error(`referral_seen_phones: ${he.message}`)

  if (stu) {
    await db.from("reviews").delete().eq("student_id", stu.id).neq("status", "approved")
    await db.storage.from("student-photos").remove([`${stu.id}.webp`, `${stu.id}.jpg`])
    const { error } = await db.from("students").delete().eq("id", stu.id) // sessions and links go with it
    if (error) throw new Error(`students: ${error.message}`)
  }
  await db.from("student_verify").delete().eq("phone", phone)

  // WhatsApp registration fee payments: keep amount and date only.
  const { data: regs } = await db.from("student_registrations").select("id").eq("phone", phone)
  const regIds = (regs ?? []).map((r) => r.id)
  if (regIds.length) {
    const { data: pays, error: pe } = await db.from("payments").select("amount, created_at, screenshot_url").in("registration_id", regIds)
    if (pe) throw new Error(`payments: ${pe.message}`) // stop before deleting anything money-related
    const lines = (pays ?? []).filter((p) => p.amount != null).map((p) => ({ source: "registration_fee", amount: p.amount, paid_at: p.created_at }))
    if (lines.length) {
      const { error } = await db.from("fee_records").insert(lines)
      if (error) throw new Error(`fee_records: ${error.message}`) // stop before deleting the payment rows
    }
    const files = (pays ?? []).map((p) => p.screenshot_url).filter(Boolean)
    if (files.length) await db.storage.from("payment-screenshots").remove(files)
    await db.from("payments").delete().in("registration_id", regIds)
    await db.from("student_registrations").delete().in("id", regIds)
  }

  const { data: convs } = await db.from("whatsapp_conversations").select("id").eq("wa_phone", phone)
  const convIds = (convs ?? []).map((c) => c.id)
  if (convIds.length) {
    await db.from("whatsapp_messages").delete().in("conversation_id", convIds)
    await db.from("whatsapp_conversations").delete().in("id", convIds)
  }

  // Course fees paid are already copied to fee_records when marked paid.
  const { error } = await db.from("enquiries").delete().eq("phone", phone)
  if (error) throw new Error(`enquiries: ${error.message}`)
  return true
}

/**
 * Daily run. Lists what is due; deletes only when the "auto_cleanup" setting is on.
 * ponytail: at most 25 people a day (stays inside the function time limit), the rest go the next days.
 */
export async function runCleanup(apply: boolean) {
  const db = getSupabaseAdmin()
  if (!db) return { apply, due: 0, deleted: 0, chats: 0 }
  const now = new Date()
  const due = (await cleanupPlan()).filter((r) => new Date(r.deleteOn) <= now)
  const yearAgo = addMonths(now, -12).toISOString()
  if (!apply) {
    const { count } = await db.from("whatsapp_messages").select("*", { count: "exact", head: true }).lt("created_at", yearAgo)
    return { apply, due: due.length, deleted: 0, chats: count ?? 0 }
  }

  let deleted = 0
  for (const r of due.slice(0, 25)) {
    try {
      if ((await deletePerson(db, r.phone)) === true) deleted++
    } catch (e) {
      console.error("[cleanup] failed for one person:", e instanceof Error ? e.message : e)
    }
  }

  // WhatsApp chats older than a year.
  const { count: chats } = await db.from("whatsapp_messages").delete({ count: "exact" }).lt("created_at", yearAgo)
  const { data: old } = await db.from("whatsapp_conversations").select("id").lt("updated_at", yearAgo).limit(500)
  for (const c of old ?? []) {
    const { count } = await db.from("whatsapp_messages").select("*", { count: "exact", head: true }).eq("conversation_id", c.id)
    if (!count) await db.from("whatsapp_conversations").delete().eq("id", c.id)
  }
  return { apply, due: due.length, deleted, chats: chats ?? 0 }
}
