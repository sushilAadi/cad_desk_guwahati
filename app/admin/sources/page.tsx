import type { Metadata } from "next"
import Link from "next/link"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { sourceReport, type SourceRow, type SourceStat } from "@/lib/sources"

export const metadata: Metadata = { title: "Sources | Admin" }
export const dynamic = "force-dynamic"

const PERIODS = [
  ["30", "Last 30 days"],
  ["90", "Last 3 months"],
  ["365", "Last year"],
  ["all", "All time"],
] as const

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString()

export default async function SourcesPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams
  const days = PERIODS.some(([v]) => v === sp.days) ? sp.days! : "90"
  const db = getSupabaseAdmin()
  let q = db?.from("enquiries").select("sources, channel, source_page, status, referred_by")
  if (q && days !== "all") q = q.gte("created_at", daysAgo(Number(days)))
  // ponytail: grouped in JS, fine for a few thousand enquiries; move to a SQL view if it grows past that
  const { data, error } = (await q?.limit(10000)) ?? { data: [], error: null }
  const r = sourceReport((data ?? []) as SourceRow[])

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Where students come from</h1>
        <p className="text-muted-foreground text-sm">
          Enquiries against students who joined (status Enrolled or Completed). Put your time and money into the sources with the most students joined, not just the most enquiries.
        </p>
      </div>

      <nav aria-label="Period" className="flex flex-wrap gap-2">
        {PERIODS.map(([v, label]) => (
          <Link key={v} href={v === "90" ? "/admin/sources" : `/admin/sources?days=${v}`} aria-current={days === v ? "page" : undefined} className={`h-8 rounded-full border px-3 text-sm leading-8 transition-colors ${days === v ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"}`}>
            {label}
          </Link>
        ))}
      </nav>

      {error ? (
        <p className="text-destructive text-sm">Couldn&apos;t load enquiries ({error.message})</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat label="Enquiries" value={r.total} />
            <Stat label="Joined" value={r.joined} />
            <Stat label="Joined out of enquiries" value={`${r.total ? Math.round((r.joined / r.total) * 100) : 0}%`} />
          </dl>
          <Table title="How they heard about us" sub="From the enquiry form. One student can tick more than one." rows={r.heard} />
          <div className="grid gap-6 xl:grid-cols-2">
            <Table title="Page they enquired from" sub="The website page where they pressed the enquiry button." rows={r.pages} />
            <Table title="Channel" sub="Website form, WhatsApp, walk-in or phone." rows={r.channels} />
          </div>
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-xl border px-4 py-3">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="text-2xl font-medium tabular-nums">{value}</dd>
    </div>
  )
}

function Table({ title, sub, rows }: { title: string; sub: string; rows: SourceStat[] }) {
  const top = Math.max(1, ...rows.map((s) => s.leads))
  return (
    <section className="overflow-hidden rounded-xl border">
      <div className="border-b px-4 py-3">
        <h2 className="text-base font-medium">{title}</h2>
        <p className="text-muted-foreground text-xs">{sub}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-muted text-muted-foreground text-xs">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">Source</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Enquiries</th>
              <th scope="col" className="px-4 py-2 text-right font-medium">Joined</th>
              <th scope="col" className="w-40 px-4 py-2 font-medium">Joined %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.name} className="border-t">
                <td className="px-4 py-2.5">
                  <span className="block">{s.name}</span>
                  <span aria-hidden className="bg-primary/15 mt-1 block h-1 rounded-full" style={{ width: `${(s.leads / top) * 100}%` }} />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{s.leads}</td>
                <td className="px-4 py-2.5 text-right font-medium tabular-nums">{s.joined}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${s.rate >= 30 ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100" : s.joined ? "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100" : "bg-muted text-muted-foreground"}`}>{s.rate}%</span>
                </td>
              </tr>
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={4} className="text-muted-foreground p-6 text-center">No enquiries in this period</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  )
}
