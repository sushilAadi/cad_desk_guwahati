import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES } from "@/lib/types"
import type { LeadItem } from "@/app/admin/leads/lead-row"

export const LEADS_PAGE_SIZE = 25
export const LEAD_TYPES = ["enquiry", "demo", "register", "internship", "job"] as const

export type LeadQuery = { page: number; type: string; status: string; q: string; course: string; from: string; period: string }
export type LeadsResult = {
  rows: LeadItem[]
  total: number // matching the filters
  counts: Record<string, number> // per type, unfiltered (tab numbers)
  stats: { pending: number; enrolled: number }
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
  }
}

/** One page of leads (25), filtered by the database. Counts are cheap head queries, run in parallel. */
export async function queryLeads(f: LeadQuery): Promise<LeadsResult> {
  const db = getSupabaseAdmin()
  const empty: LeadsResult = { rows: [], total: 0, counts: {}, stats: { pending: 0, enrolled: 0 }, fromOptions: [], error: null }
  if (!db) return empty

  let list = db
    .from("enquiries")
    .select("id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, source_page, status, admin_note, escalation_note, created_at, class_reminded_at, fee_due, fee_remind_on, fee_reminded_at", { count: "exact" })
  if (f.type) list = list.eq("request_type", f.type)
  if (f.status) list = list.eq("status", f.status)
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
    list.order("created_at", { ascending: false }).range(from, from + LEADS_PAGE_SIZE - 1),
    db.from("enquiries").select("source_page, channel").order("created_at", { ascending: false }).limit(1000),
    base(),
    ...LEAD_TYPES.map((t) => base().eq("request_type", t)),
    base().eq("status", "New"),
    base().eq("status", "Enrolled"),
  ])

  const n = (i: number) => c[i]?.count ?? 0
  return {
    rows: (page.data ?? []) as LeadItem[],
    total: page.count ?? 0,
    counts: { "": n(0), ...Object.fromEntries(LEAD_TYPES.map((t, i) => [t, n(i + 1)])) },
    stats: { pending: n(LEAD_TYPES.length + 1), enrolled: n(LEAD_TYPES.length + 2) },
    fromOptions: [...new Set((sources.data ?? []).map((s) => s.source_page ?? s.channel))].sort(),
    // a page past the end comes back as an error from PostgREST; show an empty page, not a failure
    error: page.error && page.error.code !== "PGRST103" ? page.error.message : null,
  }
}

/** Pending fees across all leads (any status, so a Completed course with money owed still counts). */
export async function getFeeSummary() {
  const { data } = (await getSupabaseAdmin()?.from("enquiries").select("phone, fee_due, fee_remind_on").not("fee_due", "is", null).limit(5000)) ?? {}
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
  const rows = data ?? []
  return {
    total: rows.reduce((t, r) => t + (r.fee_due ?? 0), 0),
    students: new Set(rows.map((r) => r.phone.replace(/\D/g, "").slice(-10))).size,
    dueNow: rows.filter((r) => r.fee_remind_on && r.fee_remind_on <= today).length,
  }
}
