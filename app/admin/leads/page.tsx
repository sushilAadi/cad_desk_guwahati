import type { Metadata } from "next"

import { getSupabaseAdmin } from "@/lib/supabase/server"

import { LeadsTable, type LeadItem } from "./lead-row"

export const metadata: Metadata = { title: "Leads | Admin" }
export const dynamic = "force-dynamic"

export default async function LeadsPage() {
  const db = getSupabaseAdmin()
  const { data, error } = db
    ? await db
        .from("enquiries")
        .select("id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, source_page, status, admin_note, escalation_note, created_at")
        .order("created_at", { ascending: false })
        .limit(500)
    : { data: [], error: null }

  const all = (data ?? []) as LeadItem[]
  const stats = [
    { label: "Pending", value: all.filter((l) => l.status === "New").length },
    { label: "Demo classes", value: all.filter((l) => l.request_type === "demo").length },
    { label: "Registrations", value: all.filter((l) => l.request_type === "register").length },
    { label: "Enrolled", value: all.filter((l) => l.status === "Enrolled").length },
  ]

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Leads</h1>
        <p className="text-muted-foreground text-sm">Everyone who enquired or registered, from the website and WhatsApp. Newest first.</p>
      </div>
      {error ? (
        <p className="text-destructive text-sm">Couldn&apos;t load leads ({error.message})</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border px-4 py-3">
                <dt className="text-muted-foreground text-xs">{s.label}</dt>
                <dd className="text-2xl font-medium tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <LeadsTable leads={all} />
        </>
      )}
    </div>
  )
}
