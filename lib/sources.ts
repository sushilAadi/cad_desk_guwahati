// "Where students come from": enquiries vs. students who joined, per source. Pure, so scripts/check-sources.mjs can test it.

export type SourceRow = { sources: string[] | null; channel: string | null; source_page: string | null; status: string; referred_by: string | null }
export type SourceStat = { name: string; leads: number; joined: number; rate: number }

const INTERNAL = new Set(["Website Form", "Student login"]) // tags we add ourselves, not answers from the student
const JOINED = new Set(["Enrolled", "Completed"])

function tally(rows: SourceRow[], keys: (r: SourceRow) => string[]): SourceStat[] {
  const m = new Map<string, { leads: number; joined: number }>()
  for (const r of rows)
    for (const k of new Set(keys(r))) {
      const s = m.get(k) ?? { leads: 0, joined: 0 }
      s.leads++
      if (JOINED.has(r.status)) s.joined++
      m.set(k, s)
    }
  return [...m]
    .map(([name, s]) => ({ name, ...s, rate: s.leads ? Math.round((s.joined / s.leads) * 100) : 0 }))
    .sort((a, b) => b.joined - a.joined || b.leads - a.leads || a.name.localeCompare(b.name))
}

/** "How did you hear about us" (one enquiry can tick several), the page they enquired from, and the channel. */
export function sourceReport(rows: SourceRow[]) {
  return {
    heard: tally(rows, (r) => {
      const h = (r.sources ?? []).filter((s) => !INTERNAL.has(s))
      if (r.referred_by) h.push("Referral code")
      return h.length ? h : ["Didn't say"]
    }),
    pages: tally(rows, (r) => [r.source_page ? (r.source_page === "/" ? "Home page" : r.source_page.replace(/^\/courses\//, "Course: ").replace(/^\//, "")) : `${r.channel ?? "Unknown"} (no page)`]),
    channels: tally(rows, (r) => [r.channel ?? "Unknown"]),
    total: rows.length,
    joined: rows.filter((r) => JOINED.has(r.status)).length,
  }
}
