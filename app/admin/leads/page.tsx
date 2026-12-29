import type { Metadata } from "next"

import { getPublicCourses } from "@/lib/public-courses"
import { LEADS_PAGE_SIZE, parseLeadQuery, queryLeads } from "@/lib/leads"
import { getReferral } from "@/lib/flags"

import { LeadsTable } from "./lead-row"

export const metadata: Metadata = { title: "Leads | Admin" }
export const dynamic = "force-dynamic"

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = parseLeadQuery(await searchParams)
  const [r, catalogue, referral] = await Promise.all([queryLeads(query), getPublicCourses(), getReferral()])
  const stats = [
    { label: "Today's calls", value: r.stats.due },
    { label: "Pending", value: r.stats.pending },
    { label: "Demo classes", value: r.counts.demo ?? 0 },
    { label: "Registrations", value: r.counts.register ?? 0 },
    { label: "Enrolled", value: r.stats.enrolled },
  ]

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Leads</h1>
        <p className="text-muted-foreground text-sm">Everyone who enquired or registered, from the website and WhatsApp. Newest first.</p>
      </div>
      {r.error ? (
        <p className="text-destructive text-sm">Couldn&apos;t load leads ({r.error})</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border px-4 py-3">
                <dt className="text-muted-foreground text-xs">{s.label}</dt>
                <dd className="text-2xl font-medium tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <LeadsTable
            leads={r.rows}
            total={r.total}
            counts={{ ...r.counts, due: r.stats.due, enrolled: r.stats.enrolled, joining: r.stats.joining }}
            query={query}
            pageSize={LEADS_PAGE_SIZE}
            courseOptions={[...new Set(catalogue.map((c) => c.title))].sort()}
            fromOptions={r.fromOptions}
            referral={referral}
          />
        </>
      )}
    </div>
  )
}
