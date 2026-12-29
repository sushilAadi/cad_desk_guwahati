import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES } from "@/lib/types"
import { CLOSED_STATUSES } from "@/lib/followup"
import { istDatePlus } from "@/lib/reminders"
import type { LeadItem } from "@/app/admin/leads/lead-row"

export const LEADS_PAGE_SIZE = 25
export const LEAD_TYPES = ["enquiry", "demo", "register", "internship", "job"] as const

export type LeadQuery = { page: number; type: string; status: string; q: string; course: string; from: string; period: string; due: string }
export type LeadsResult = {
  rows: LeadItem[]
  total: number // matching the filters
  counts: Record<string, number> // per type, unfiltered (tab numbers)
  stats: { pending: number; enrolled: number; due: number; joining: number }
  fromOptions: string[]
  error: string | null
}

const clean = (s: string) => s.replace(/[,()*"\\%]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)

/** Reads the URL (?page=2&type=demo...) into a safe query. Anything unknown is ignored. */
export function parseLeadQuery(sp: Record<string, string | string[] | undefined>): LeadQuery {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) ?? ""
  const page = Math.max(1, Math.min(10000, parseInt(one("page"), 10) || 1))
  return {
    page,
    type: (LEAD_TYPES as readonly string[]).includes(one("type")) ? one("type") : "",
    status: (LEAD_STATUSES as readonly string[]).includes(one("status")) ? one("status") : "",
    q: clean(one("q")),
    course: clean(one("course")),
    from: one("from").slice(0, 120),
    period: ["1", "7", "30"].includes(one("period")) ? one("period") : "",
    due: one("due") === "1" ? "1" : "",
  }
}

/** New columns read with every lead, plus who referred them. */
export const LEAD_EXTRA = "enrolled_courses, follow_up_on, demo_on, demo_slot, called_at, messaged_at, recontacted_at, referred_by, course_fee, referral_reward, reward_given_at, referrer:students!referred_by(name, code)"

/** "Today's calls": still open, and either never called (Pending) or the next-call date is today or earlier. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function dueCalls<T extends { not: any; or: any }>(q: T): T {
  return q.not("status", "in", `(${CLOSED_STATUSES.map((s) => `"${s}"`).join(",")})`).or(`status.eq.New,follow_up_on.lte.${istDatePlus(0)}`)
}

/** Count for the sidebar badge. */
export async function countDueCalls() {
  const db = getSupabaseAdmin()
  if (!db) return 0
  const { count } = await dueCalls(db.from("enquiries").select("id", { count: "exact", head: true }))
  return count ?? 0
}

/** One page of leads (25), filtered by the database. Counts are cheap head queries, run in parallel. */
export async function queryLeads(f: LeadQuery): Promise<LeadsResult> {
  const db = getSupabaseAdmin()
  const empty: LeadsResult = { rows: [], total: 0, counts: {}, stats: { pending: 0, enrolled: 0, due: 0, joining: 0 }, fromOptions: [], error: null }
  if (!db) return empty

  let list = db
    .from("enquiries")
    .select(`id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, source_page, status, admin_note, escalation_note, created_at, class_reminded_at, fee_due, fee_remind_on, fee_reminded_at, ${LEAD_EXTRA}`, { count: "exact" })
  if (f.type) list = list.eq("request_type", f.type)
  if (f.status) list = list.eq("status", f.status)
  if (f.due) list = dueCalls(list)
  if (f.period) list = list.gte("created_at", new Date(Date.now() - Number(f.period) * 86400000).toISOString())
  if (f.from) list = f.from.startsWith("/") ? list.eq("source_page", f.from) : list.is("source_page", null).eq("channel", f.from)
  if (f.course) list = list.or(`course.eq."${f.course}",courses.cs."[{\\"name\\":\\"${f.course}\\"}]"`)
  if (f.q) {
    const digits = f.q.replace(/\D/g, "")
    list = list.or([`name.ilike.*${f.q}*`, `course.ilike.*${f.q}*`, digits.length >= 3 ? `phone.ilike.*${digits}*` : ""].filter(Boolean).join(","))
  }
  const from = (f.page - 1) * LEADS_PAGE_SIZE

  const base = () => db.from("enquiries").select("id", { count: "exact", head: true })
  const [page, sources, ...c] = await Promise.all([
    (f.due || f.status === "Join Later" ? list.order("follow_up_on", { ascending: true, nullsFirst: true }) : list).order("created_at", { ascending: false }).range(from, from + LEADS_PAGE_SIZE - 1),
    db.from("enquiries").select("source_page, channel").order("created_at", { ascending: false }).limit(1000),
    base(),
    ...LEAD_TYPES.map((t) => base().eq("request_type", t)),
    base().eq("status", "New"),
    base().eq("status", "Enrolled"),
    dueCalls(base()),
    base().eq("status", "Join Later"),
  ])

  const n = (i: number) => c[i]?.count ?? 0
  const rows = (page.data ?? []) as unknown as LeadItem[] // referrer is one row (many-to-one); the inferred array type is wrong
  // rewards already given to each referrer on this page, for the "limit reached" check
  const referrers = [...new Set(rows.map((r) => r.referred_by).filter((x): x is string => !!x))]
  if (referrers.length) {
    const { data: given } = await db.from("enquiries").select("referred_by").in("referred_by", referrers).not("reward_given_at", "is", null).limit(5000)
    for (const r of rows) if (r.referred_by) r.referrer_rewards = (given ?? []).filter((g) => g.referred_by === r.referred_by).length
  }
  return {
    rows,
    total: page.count ?? 0,
    counts: { "": n(0), ...Object.fromEntries(LEAD_TYPES.map((t, i) => [t, n(i + 1)])) },
    stats: { pending: n(LEAD_TYPES.length + 1), enrolled: n(LEAD_TYPES.length + 2), due: n(LEAD_TYPES.length + 3), joining: n(LEAD_TYPES.length + 4) },
    fromOptions: [...new Set((sources.data ?? []).map((s) => s.source_page ?? s.channel))].sort(),
    // a page past the end comes back as an error from PostgREST; show an empty page, not a failure
    error: page.error && page.error.code !== "PGRST103" ? page.error.message : null,
  }
}

/** Pending fees across all leads (any status, so a Completed course with money owed still counts). */
export async function getFeeSummary() {
  const { data } = (await getSupabaseAdmin()?.from("enquiries").select("phone, fee_due, fee_remind_on, course_fee").or("fee_due.not.is.null,course_fee.not.is.null").limit(5000)) ?? {}
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
  const all = data ?? []
  const rows = all.filter((r) => r.fee_due != null)
  // a lead with only a pending amount (no total saved) counts that amount as its total
  const fee = all.reduce((t, r) => t + Math.max(r.course_fee ?? 0, r.fee_due ?? 0), 0)
  const total = rows.reduce((t, r) => t + (r.fee_due ?? 0), 0)
  return {
    total,
    fee,
    paid: fee - total,
    students: new Set(rows.map((r) => r.phone.replace(/\D/g, "").slice(-10))).size,
    dueNow: rows.filter((r) => r.fee_remind_on && r.fee_remind_on <= today).length,
  }
}
