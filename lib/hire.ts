import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { studentId } from "@/lib/student"

export type HireCard = { id: string; name: string; course: string | null; skills: string[]; photo: string | null }
export type HirePage = { cards: HireCard[]; total: number; more: boolean }

export const HIRE_PAGE_SIZE = 20

/** "AutoCAD, revit" -> ["autocad", "revit"]. Characters that would break the PostgREST or-filter or act as wildcards are dropped. */
export function hireTerms(q: string): string[] {
  return q
    .toLowerCase()
    .split(",")
    .map((t) => t.replace(/[^\p{L}\p{N} +#&/-]/gu, "").replace(/\s+/g, " ").trim())
    .filter((t) => t.length >= 2)
    .slice(0, 5)
}

export const publicName = (full: string) => {
  const [first, ...rest] = full.trim().split(/\s+/)
  const last = rest.at(-1)
  const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1).toLowerCase()
  return first ? `${cap(first)}${last ? ` ${last[0]!.toUpperCase()}.` : ""}` : "Student"
}
const splitSkills = (s: string | null) => (s ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 8)

/** One page of approved job-referral students. Search runs in the database (indexed, see migration 20261216_hire_search). */
export async function searchHire(q: string, page: number): Promise<HirePage> {
  const terms = hireTerms(q)
  const from = Math.max(0, page) * HIRE_PAGE_SIZE
  const db = getSupabaseAdmin()

  let real: HireCard[] = []
  let total = 0
  if (db) {
    const filtered = (head: boolean) => {
      let q2 = db.from("students").select("id, code, name, course, skills", { count: "exact", head }).eq("job", "yes").neq("status", "blocked")
      if (terms.length) q2 = q2.or(terms.flatMap((t) => [`course.ilike.*${t}*`, `skills.ilike.*${t}*`]).join(","))
      return q2
    }
    const { data, count, error } = await filtered(false).order("updated_at", { ascending: false }).range(from, from + HIRE_PAGE_SIZE - 1)
    // a page that starts past the last real student comes back as an error with no count, so ask for the count alone
    total = error ? ((await filtered(true)).count ?? 0) : (count ?? 0)
    const rows = error ? [] : (data ?? [])
    const photos = await photoMap(db, rows.map((s) => s.id))
    real = rows.map((s) => ({ id: studentId(s.code), name: publicName(s.name), course: s.course, skills: splitSkills(s.skills), photo: photos.get(s.id) ?? null }))
  }
  return { cards: real, total, more: from + real.length < total }
}

/** Photo URLs for one page in a single storage call (not one call per student). */
async function photoMap(db: NonNullable<ReturnType<typeof getSupabaseAdmin>>, ids: string[]) {
  const out = new Map<string, string>()
  if (!ids.length) return out
  // ponytail: one list of the bucket (up to 1000 files); move photo paths into a column if it grows past that
  const { data } = await db.storage.from("student-photos").list("", { limit: 1000 })
  const want = new Set(ids)
  for (const f of data ?? []) {
    const id = f.name.replace(/\.(webp|jpg)$/, "")
    if (!want.has(id) || (out.has(id) && f.name.endsWith(".jpg"))) continue // prefer .webp
    const v = new Date(f.updated_at ?? Date.now()).getTime()
    out.set(id, `${db.storage.from("student-photos").getPublicUrl(f.name).data.publicUrl}?v=${v}`)
  }
  return out
}
