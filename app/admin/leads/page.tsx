import type { Metadata } from "next"
import Link from "next/link"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { LEAD_STATUSES, STATUS_LABEL, type LeadStatus } from "@/lib/types"

import { LeadRow, type LeadItem } from "./lead-row"

export const metadata: Metadata = { title: "Leads | Admin" }
export const dynamic = "force-dynamic"

type Search = { status?: string; type?: string; q?: string }

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams
  const db = getSupabaseAdmin()
  const { data, error } = db
    ? await db
        .from("enquiries")
        .select("id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, status, called_at, messaged_at, admin_note, escalation_note, created_at")
        .order("created_at", { ascending: false })
        .limit(500)
    : { data: [], error: null }

  if (error) {
    return (
      <Shell>
        <p className="text-destructive text-sm">
          Couldn&apos;t load leads ({error.message}). If this says a column does not exist, run{" "}
          <code>supabase/migrations/20261215_lead_tracking.sql</code> in the Supabase SQL Editor.
        </p>
      </Shell>
    )
  }

  const all = (data ?? []) as LeadItem[]
  const q = (sp.q ?? "").trim().toLowerCase()
  const leads = all.filter(
    (l) =>
      (!sp.status || l.status === sp.status) &&
      (!sp.type || l.request_type === sp.type) &&
      (!q || l.name.toLowerCase().includes(q) || l.phone.includes(q.replace(/\D/g, "") || q))
  )

  const count = (s: LeadStatus) => all.filter((l) => l.status === s).length
  const stats = [
    { label: "Pending", value: count("New") },
    { label: "Not called yet", value: all.filter((l) => !l.called_at).length },
    { label: "Registrations", value: all.filter((l) => l.request_type === "register").length },
    { label: "Enrolled", value: count("Enrolled") },
  ]

  const href = (p: Search) => {
    const next = { ...sp, ...p }
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString()
    return `/admin/leads${qs ? `?${qs}` : ""}`
  }

  return (
    <Shell>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border p-4">
            <p className="text-muted-foreground text-xs">{s.label}</p>
            <p className="font-[family-name:var(--font-display)] text-3xl">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          <Chip href={href({ status: undefined })} active={!sp.status}>All ({all.length})</Chip>
          {LEAD_STATUSES.map((s) => (
            <Chip key={s} href={href({ status: s })} active={sp.status === s}>
              {STATUS_LABEL[s]} ({count(s)})
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip href={href({ type: undefined })} active={!sp.type}>Enquiries + registrations</Chip>
          <Chip href={href({ type: "enquiry" })} active={sp.type === "enquiry"}>Enquiries</Chip>
          <Chip href={href({ type: "register" })} active={sp.type === "register"}>Registrations</Chip>
          <form action="/admin/leads" className="ml-auto flex gap-2">
            {sp.status ? <input type="hidden" name="status" value={sp.status} /> : null}
            {sp.type ? <input type="hidden" name="type" value={sp.type} /> : null}
            <input
              name="q"
              defaultValue={sp.q}
              placeholder="Search name or phone"
              className="border-input bg-background h-9 w-56 rounded-md border px-3 text-sm"
            />
          </form>
        </div>
      </div>

      <ul className="divide-y rounded-xl border">
        {leads.map((l) => (
          <LeadRow key={l.id} lead={l} />
        ))}
        {!leads.length ? <li className="text-muted-foreground p-6 text-sm">No leads match.</li> : null}
      </ul>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Leads</h1>
        <p className="text-muted-foreground text-sm">Everyone who enquired or registered, from the website and WhatsApp. Newest first.</p>
      </div>
      {children}
    </div>
  )
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        active ? "bg-primary text-primary-foreground border-primary" : "hover:bg-muted"
      }`}
    >
      {children}
    </Link>
  )
}
