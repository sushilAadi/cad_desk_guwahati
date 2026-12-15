"use client"

import { useMemo, useState, useTransition } from "react"
import { Phone, Search } from "lucide-react"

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

export function LeadsTable({ leads }: { leads: LeadItem[] }) {
  const [q, setQ] = useState("")
  const [status, setStatusFilter] = useState("")
  const [type, setType] = useState("")
  const [course, setCourse] = useState("")
  const [from, setFrom] = useState("")
  const [period, setPeriod] = useState("")
  const [now] = useState(() => Date.now())

  const courseOf = (l: LeadItem) => l.courses?.map((c) => c.name).filter((n): n is string => !!n) ?? (l.course ? [l.course] : [])
  const courseOptions = useMemo(() => [...new Set(leads.flatMap(courseOf))].sort(), [leads])
  const fromOptions = useMemo(() => [...new Set(leads.map((l) => l.source_page ?? l.channel))].sort(), [leads])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase().replace(/\s/g, "")
    return leads.filter(
      (l) =>
        (!status || l.status === status) &&
        (!type || l.request_type === type) &&
        (!course || courseOf(l).includes(course)) &&
        (!from || (l.source_page ?? l.channel) === from) &&
        (!period || now - new Date(l.created_at).getTime() < Number(period) * 86400000) &&
        (!s ||
          l.name.toLowerCase().replace(/\s/g, "").includes(s) ||
          l.phone.includes(s) ||
          (l.course ?? "").toLowerCase().replace(/\s/g, "").includes(s))
    )
  }, [leads, q, status, type, course, from, period, now])

  return (
    <div className="overflow-hidden rounded-xl border">
      <nav aria-label="Type" className="flex border-b px-3">
        {([["", "All"], ["enquiry", "Enquiries"], ["demo", "Demo classes"], ["register", "Registrations"], ["internship", "Internship"], ["job", "Job referral"]] as const).map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => setType(v)}
            aria-current={type === v ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              type === v ? "border-primary text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            {label} <span className="text-muted-foreground ml-1 text-xs tabular-nums">{v ? leads.filter((l) => l.request_type === v).length : leads.length}</span>
          </button>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search</span>
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or course" className={`${field} w-full pl-9`} />
        </label>
        <select value={course} onChange={(e) => setCourse(e.target.value)} aria-label="Filter by course" className={`${field} max-w-48`}>
          <option value="">All courses</option>
          {courseOptions.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={from} onChange={(e) => setFrom(e.target.value)} aria-label="Filter by where they came from" className={`${field} max-w-48`}>
          <option value="">Came from anywhere</option>
          {fromOptions.map((f) => (
            <option key={f} value={f}>{f.startsWith("/") ? f.replace("/courses/", "course: ").replace(/^\//, "") : f}</option>
          ))}
        </select>
        <select value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Filter by date" className={field}>
          <option value="">Any time</option>
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
        <select value={status} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter by status" className={field}>
          <option value="">All statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <span className="text-muted-foreground ml-auto text-xs tabular-nums">{shown.length} of {leads.length}</span>
      </div>

      <div className="overflow-x-auto">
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
            {shown.map((l) => (
              <Row key={l.id} lead={l} />
            ))}
            {!shown.length ? (
              <tr>
                <td colSpan={7} className="text-muted-foreground p-8 text-center">No leads match</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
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
