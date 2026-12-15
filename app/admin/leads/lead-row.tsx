"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Phone, Search } from "lucide-react"

import { LEAD_STATUSES, STATUS_LABEL, type LeadStatus } from "@/lib/types"

import { setNote, setStatus } from "./actions"
import { WhatsAppIcon } from "@/components/icons/whatsapp"

export type LeadItem = {
  id: string
  name: string
  phone: string
  email: string | null
  course: string | null
  courses: { name?: string }[] | null
  qualification: string | null
  batch_time: string | null
  channel: string
  request_type: "enquiry" | "register" | "demo" | "internship" | "job"
  source_page: string | null
  status: LeadStatus
  admin_note: string | null
  escalation_note: string | null
  created_at: string
}

// whole status box is coloured by meaning
const TONE: Record<LeadStatus, string> = {
  New: "bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-900/40 dark:text-amber-100",
  "No Answer": "bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-900/40 dark:text-orange-100",
  "Call Back": "bg-yellow-100 text-yellow-950 border-yellow-300 dark:bg-yellow-900/40 dark:text-yellow-100",
  Contacted: "bg-sky-100 text-sky-950 border-sky-300 dark:bg-sky-900/40 dark:text-sky-100",
  "Counseling Scheduled": "bg-violet-100 text-violet-950 border-violet-300 dark:bg-violet-900/40 dark:text-violet-100",
  Completed: "bg-sky-100 text-sky-950 border-sky-300 dark:bg-sky-900/40 dark:text-sky-100",
  Enrolled: "bg-emerald-100 text-emerald-950 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-100",
  Lost: "bg-red-100 text-red-950 border-red-300 dark:bg-red-900/40 dark:text-red-100",
  "Wrong Number": "bg-zinc-200 text-zinc-900 border-zinc-400 dark:bg-zinc-800 dark:text-zinc-100",
}

const AVATAR = [
  "bg-sky-100 text-sky-900",
  "bg-amber-100 text-amber-900",
  "bg-emerald-100 text-emerald-900",
  "bg-rose-100 text-rose-900",
  "bg-violet-100 text-violet-900",
]

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })

const phoneText = (d: string) => (d.length === 12 && d.startsWith("91") ? `${d.slice(2, 7)} ${d.slice(7)}` : `+${d}`)

const field = "border-input bg-background h-9 rounded-md border px-2 text-sm"

type Query = { page: number; type: string; status: string; q: string; course: string; from: string; period: string }

export function LeadsTable({ leads, total, counts, query, pageSize, courseOptions, fromOptions }: { leads: LeadItem[]; total: number; counts: Record<string, number>; query: Query; pageSize: number; courseOptions: string[]; fromOptions: string[] }) {
  const router = useRouter()
  const [loading, go] = useTransition()
  const [q, setQ] = useState(query.q)

  // Every filter lives in the URL; the server sends back just one page. The old rows stay on screen (dimmed) until the new ones are ready.
  const nav = (patch: Partial<Query>) => {
    const next: Query = { ...query, page: 1, ...patch }
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(next)) if (v && !(k === "page" && v === 1)) p.set(k, String(v))
    go(() => router.replace(`/admin/leads${p.size ? `?${p}` : ""}`, { scroll: false }))
  }

  // search waits until typing pauses
  useEffect(() => {
    if (q.trim() === query.q) return
    const t = setTimeout(() => nav({ q }), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const pages = Math.max(1, Math.ceil(total / pageSize))
  const first = total ? (query.page - 1) * pageSize + 1 : 0
  const last = Math.min(total, query.page * pageSize)

  return (
    <div className="overflow-hidden rounded-xl border">
      <nav aria-label="Type" className="flex overflow-x-auto border-b px-3">
        {([["", "All"], ["enquiry", "Enquiries"], ["demo", "Demo classes"], ["register", "Registrations"], ["internship", "Internship"], ["job", "Job referral"]] as const).map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => nav({ type: v })}
            aria-current={query.type === v ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              query.type === v ? "border-primary text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            {label} <span className="text-muted-foreground ml-1 text-xs tabular-nums">{counts[v] ?? 0}</span>
          </button>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search</span>
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or course" className={`${field} w-full pl-9`} />
        </label>
        <select value={query.course} onChange={(e) => nav({ course: e.target.value })} aria-label="Filter by course" className={`${field} max-w-48`}>
          <option value="">All courses</option>
          {courseOptions.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={query.from} onChange={(e) => nav({ from: e.target.value })} aria-label="Filter by where they came from" className={`${field} max-w-48`}>
          <option value="">Came from anywhere</option>
          {fromOptions.map((f) => (
            <option key={f} value={f}>{f.startsWith("/") ? f.replace("/courses/", "course: ").replace(/^\//, "") : f}</option>
          ))}
        </select>
        <select value={query.period} onChange={(e) => nav({ period: e.target.value })} aria-label="Filter by date" className={field}>
          <option value="">Any time</option>
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
        <select value={query.status} onChange={(e) => nav({ status: e.target.value })} aria-label="Filter by status" className={field}>
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums" aria-live="polite">{total ? `${first}–${last} of ${total}` : "0 leads"}</span>
      </div>

      <div className={`overflow-x-auto transition-opacity duration-150 ${loading ? "pointer-events-none opacity-50" : ""}`} aria-busy={loading}>
        <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Leads</caption>
          <thead className="bg-muted text-muted-foreground text-xs">
            <tr>
              {["Student", "Type", "Phone", "Came in", "Status", "Note", "Chat"].map((h) => (
                <th key={h} scope="col" className={`border-r border-b px-3 py-2.5 font-medium last:border-r-0 ${h === "Student" ? "w-[300px] min-w-[300px]" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <Row key={l.id} lead={l} />
            ))}
            {!leads.length ? (
              <tr>
                <td colSpan={7} className="text-muted-foreground p-8 text-center">No leads match</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t p-3 text-sm">
          <button type="button" disabled={query.page <= 1 || loading} onClick={() => nav({ page: query.page - 1 })} className="hover:bg-muted inline-flex h-8 items-center gap-1 rounded-md border px-3 font-medium transition-colors disabled:opacity-40">
            <ChevronLeft className="size-4" /> Previous
          </button>
          <span className="text-muted-foreground tabular-nums">Page {query.page} of {pages}</span>
          <button type="button" disabled={query.page >= pages || loading} onClick={() => nav({ page: query.page + 1 })} className="hover:bg-muted inline-flex h-8 items-center gap-1 rounded-md border px-3 font-medium transition-colors disabled:opacity-40">
            Next <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}

function Row({ lead }: { lead: LeadItem }) {
  const [pending, start] = useTransition()
  const [note, setNoteText] = useState(lead.admin_note ?? "")
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      setError(null)
      try {
        await fn()
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't save")
      }
    })

  const digits = lead.phone.replace(/\D/g, "")
  const courses = lead.courses?.map((c) => c.name).filter(Boolean).join(", ") || lead.course || "No course chosen"
  const message = lead.escalation_note?.split(" | ").find((p) => p.startsWith("Message: "))?.slice(9)
  const cell = "border-r border-b px-3 py-3 align-top last:border-r-0"

  return (
    <tr className={`bg-background hover:bg-muted/40 transition-colors ${pending ? "opacity-60" : ""}`}>
      <td className={cell}>
        <div className="flex items-start gap-3">
          <span aria-hidden className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-semibold ${AVATAR[(lead.name.charCodeAt(0) || 0) % AVATAR.length]}`}>
            {lead.name.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="font-medium">{lead.name}</p>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              title={courses}
              aria-expanded={open}
              className={`text-muted-foreground text-left text-xs ${open ? "" : "line-clamp-2"}`}
            >
              {courses}
            </button>
            {lead.qualification || lead.batch_time ? (
              <p className="text-muted-foreground text-xs">{[lead.qualification, lead.batch_time].filter(Boolean).join(" · ")}</p>
            ) : null}
            {message ? <p className="text-muted-foreground mt-1 line-clamp-2 text-xs" title={message}>&ldquo;{message}&rdquo;</p> : null}
          </div>
        </div>
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${lead.request_type === "register" ? "bg-primary text-primary-foreground" : lead.request_type === "internship" ? "bg-lime-100 text-lime-950 dark:bg-lime-900/40 dark:text-lime-100" : lead.request_type === "job" ? "bg-rose-100 text-rose-950 dark:bg-rose-900/40 dark:text-rose-100" : lead.request_type === "demo" ? "bg-sky-100 text-sky-950 dark:bg-sky-900/40 dark:text-sky-100" : "bg-muted"}`}>
          {{ register: "Registration", demo: "Demo class", internship: "Internship", job: "Job referral", enquiry: "Enquiry" }[lead.request_type]}
        </span>
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <a href={`tel:+${digits}`} className="inline-flex items-center gap-1.5 font-medium tabular-nums underline-offset-2 hover:underline">
          <Phone className="text-muted-foreground size-3.5" /> {phoneText(digits)}
        </a>
        {lead.email ? <p className="text-muted-foreground text-xs">{lead.email}</p> : null}
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <p className="tabular-nums">{when(lead.created_at)}</p>
        <p className="text-muted-foreground text-xs">{lead.channel}</p>
        {lead.source_page ? <p className="text-muted-foreground max-w-40 truncate text-xs" title={lead.source_page}>from {lead.source_page.replace("/courses/", "")}</p> : null}
      </td>
      <td className={cell}>
          <select
            value={lead.status}
            onChange={(e) => run(() => setStatus(lead.id, e.target.value as LeadStatus))}
            className={`h-8 w-44 rounded-md border px-2 text-sm font-medium ${TONE[lead.status]}`}
            aria-label={`Status for ${lead.name}`}
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
      </td>
      <td className={cell}>
        <textarea
          value={note}
          onChange={(e) => setNoteText(e.target.value)}
          onBlur={() => note !== (lead.admin_note ?? "") && run(() => setNote(lead.id, note))}
          placeholder="Add a note"
          rows={1}
          className="border-input bg-background w-48 resize-y rounded-md border px-2 py-1 text-sm"
        />
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </td>
      <td className={cell}>
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noreferrer"
          className="hover:bg-muted inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm whitespace-nowrap transition-colors"
        >
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
      </td>
    </tr>
  )
}
