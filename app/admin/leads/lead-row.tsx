"use client"

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Trash2, CalendarClock, ChevronLeft, GraduationCap, ChevronRight, Gift, Pencil, PhoneCall, Save, Search, X } from "lucide-react"

import { LEAD_STATUSES, STATUS_LABEL, type LeadStatus } from "@/lib/types"

import { dayLabel, istDatePlus, lastMessaged } from "@/lib/reminders"
import { CLOSED_STATUSES, shortDay } from "@/lib/followup"
import { paidSoFar, REWARD_PAID_PERCENT, rewardState } from "@/lib/referral"

export type Referral = { on: boolean; friend: number; reward: number; cap: number } // same shape as getReferral() in lib/flags (server-only)
const NO_REFERRAL: Referral = { on: false, friend: 0, reward: 0, cap: 0 }

import { deleteLead, markRewardGiven, setEnrolledCourses, setFee, setFollowUp, setNote, setStatus, touchContact } from "./actions"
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
  class_reminded_at: string | null
  fee_due: number | null
  fee_remind_on: string | null
  fee_reminded_at: string | null
  class_reminder_count?: number
  fee_reminder_count?: number
  fee_paid_at?: string | null
  fee_paid_amount?: number | null
  follow_up_on?: string | null
  demo_on?: string | null
  demo_slot?: string | null
  called_at?: string | null
  messaged_at?: string | null
  recontacted_at?: string | null
  referrer?: { name: string; code: number } | null
  referred_by?: string | null
  course_fee?: number | null
  enrolled_courses?: string[] | null
  referral_reward?: number | null
  reward_given_at?: string | null
  referrer_rewards?: number // rewards already given to the same referrer
}

// whole status box is coloured by meaning
export const TONE: Record<LeadStatus, string> = {
  New: "bg-amber-100 text-amber-950 border-amber-300 dark:bg-amber-900/40 dark:text-amber-100",
  "No Answer": "bg-orange-100 text-orange-950 border-orange-300 dark:bg-orange-900/40 dark:text-orange-100",
  "Call Back": "bg-yellow-100 text-yellow-950 border-yellow-300 dark:bg-yellow-900/40 dark:text-yellow-100",
  "Join Later": "bg-indigo-100 text-indigo-950 border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-100",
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

type Query = { page: number; type: string; status: string; q: string; course: string; from: string; period: string; due: string }

export function LeadsTable({ leads, total, counts, query, pageSize, courseOptions, fromOptions, referral = NO_REFERRAL }: { leads: LeadItem[]; total: number; counts: Record<string, number>; query: Query; pageSize: number; courseOptions: string[]; fromOptions: string[]; referral?: Referral }) {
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

  const enrolledTab = !query.due && query.status === "Enrolled"
  const joinTab = !query.due && query.status === "Join Later"
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const first = total ? (query.page - 1) * pageSize + 1 : 0
  const last = Math.min(total, query.page * pageSize)

  return (
    <div className="overflow-hidden rounded-xl border">
      <nav aria-label="Type" className="flex overflow-x-auto border-b px-3">
        <button
          type="button"
          onClick={() => nav({ due: query.due ? "" : "1", type: "" })}
          aria-current={query.due ? "page" : undefined}
          title="Pending leads, and leads whose next-call date is today or earlier"
          className={`-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${query.due ? "border-rose-600 text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"}`}
        >
          <PhoneCall className="size-4" /> Today&apos;s calls <span className={`ml-1 rounded-full px-1.5 text-xs tabular-nums ${counts.due ? "bg-rose-600 text-white" : "text-muted-foreground"}`}>{counts.due ?? 0}</span>
        </button>
        {([["", "All"], ["enquiry", "Enquiries"], ["demo", "Demo classes"], ["register", "Registrations"], ["internship", "Internship"], ["job", "Job referral"]] as const).map(([v, label]) => (
          <button
            key={v}
            type="button"
            onClick={() => nav({ type: v, due: "", status: "" })}
            aria-current={!query.due && !enrolledTab && !joinTab && query.type === v ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
              !query.due && !enrolledTab && !joinTab && query.type === v ? "border-primary text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"
            }`}
          >
            {label} <span className="text-muted-foreground ml-1 text-xs tabular-nums">{counts[v] ?? 0}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => nav(joinTab ? { status: "" } : { status: "Join Later", type: "", due: "" })}
          aria-current={joinTab ? "page" : undefined}
          className={`-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${joinTab ? "border-indigo-600 text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"}`}
        >
          <CalendarClock className="size-4" /> Joining later <span className="text-muted-foreground ml-1 text-xs tabular-nums">{counts.joining ?? 0}</span>
        </button>
        <button
          type="button"
          onClick={() => nav(enrolledTab ? { status: "" } : { status: "Enrolled", type: "", due: "" })}
          aria-current={enrolledTab ? "page" : undefined}
          className={`-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${enrolledTab ? "border-emerald-600 text-foreground" : "text-muted-foreground hover:text-foreground border-transparent"}`}
        >
          <GraduationCap className="size-4" /> Enrolled <span className="text-muted-foreground ml-1 text-xs tabular-nums">{counts.enrolled ?? 0}</span>
        </button>
      </nav>
      {query.due ? (
        <div className="border-b bg-rose-50 px-4 py-3 text-sm dark:bg-rose-950/20">
          <p className="font-medium">Who to call today</p>
          <p className="text-muted-foreground">
            New leads nobody has called yet, and leads whose next-call date is today or already passed (shown in red). After the call, change the status or pick a new date, and the lead leaves this list. Enrolled, Not interested and Wrong number never show here.
          </p>
        </div>
      ) : null}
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
              {["Student", "Type", "Came in", "Status", "Note", "Action"].map((h) => (
                <th key={h} scope="col" className={`border-r border-b px-3 py-2.5 font-medium last:border-r-0 ${h === "Student" ? "w-[300px] min-w-[300px]" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => (
              <Row key={l.id} lead={l} referral={referral} courseOptions={courseOptions} />
            ))}
            {!leads.length ? (
              <tr>
                <td colSpan={6} className="text-muted-foreground p-8 text-center">No leads match</td>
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

function Row({ lead, referral, courseOptions }: { lead: LeadItem; referral: Referral; courseOptions: string[] }) {
  const [pending, start] = useTransition()
  const [askFee, setAskFee] = useState(false)
  const [leaving, setLeaving] = useState<LeadStatus | null>(null) // waiting for "Yes, change" to leave Enrolled
  const [note, setNoteText] = useState(lead.admin_note ?? "")
  const [editNote, setEditNote] = useState(!lead.admin_note)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [sureDel, setSureDel] = useState(false)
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
            <p className="font-medium">
              {lead.name}{" "}
              <a href={`tel:+${digits}`} onClick={() => run(() => touchContact(lead.id, "call"))} className="text-muted-foreground font-normal tabular-nums underline-offset-2 hover:underline">({phoneText(digits)})</a>
            </p>
            {lead.email ? <p className="text-muted-foreground text-xs">{lead.email}</p> : null}
            {lead.called_at ? <p className="text-muted-foreground text-xs">{lastMessaged(lead.called_at).replace("Messaged", "Called")}</p> : null}
            <button
              type="button"
              onClick={() => setOpen(!open)}
              title={courses}
              aria-expanded={open}
              className={`text-muted-foreground text-left text-xs ${open ? "" : "line-clamp-2"}`}
            >
              {courses}
            </button>
            {lead.status === "Enrolled" && lead.enrolled_courses ? <JoinedSummary lead={lead} /> : null}
            {lead.qualification || lead.batch_time ? (
              <p className="text-muted-foreground text-xs">{[lead.qualification, lead.batch_time].filter(Boolean).join(" · ")}</p>
            ) : null}
            {message ? <p className="text-muted-foreground mt-1 line-clamp-2 text-xs" title={message}>&ldquo;{message}&rdquo;</p> : null}
            {lead.demo_on ? (
              <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-sky-100 px-1.5 py-0.5 text-xs font-medium text-sky-950 dark:bg-sky-900/40 dark:text-sky-100">
                <CalendarClock className="size-3.5" /> Demo {shortDay(lead.demo_on)}{lead.demo_slot ? `, ${lead.demo_slot}` : ""}
              </p>
            ) : null}
            {lead.referrer ? <RewardLine lead={lead} referral={referral} openFee={() => setAskFee(true)} /> : null}
          </div>
        </div>
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${lead.request_type === "register" ? "bg-primary text-primary-foreground" : lead.request_type === "internship" ? "bg-lime-100 text-lime-950 dark:bg-lime-900/40 dark:text-lime-100" : lead.request_type === "job" ? "bg-rose-100 text-rose-950 dark:bg-rose-900/40 dark:text-rose-100" : lead.request_type === "demo" ? "bg-sky-100 text-sky-950 dark:bg-sky-900/40 dark:text-sky-100" : "bg-muted"}`}>
          {{ register: "Registration", demo: "Demo class", internship: "Internship", job: "Job referral", enquiry: "Enquiry" }[lead.request_type]}
        </span>
      </td>
      <td className={`${cell} whitespace-nowrap`}>
        <p className="tabular-nums">{when(lead.created_at)}</p>
        <p className="text-muted-foreground text-xs">{lead.channel}</p>
        {lead.source_page ? <p className="text-muted-foreground max-w-40 truncate text-xs" title={lead.source_page}>from {lead.source_page.replace("/courses/", "")}</p> : null}
      </td>
      <td className={cell}>
          <select
            value={lead.status}
            onChange={(e) => {
              const s = e.target.value as LeadStatus
              // leaving Enrolled is easy to do by mistake: ask first
              if (lead.status === "Enrolled") return setLeaving(s)
              run(() => setStatus(lead.id, s))
              setAskFee(s === "Enrolled")
            }}
            className={`h-8 w-44 rounded-md border px-2 text-sm font-medium ${TONE[lead.status]}`}
            aria-label={`Status for ${lead.name}`}
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
          {leaving ? (
            <div className="mt-2 flex w-64 flex-col gap-2 rounded-md border border-rose-300 bg-rose-50 p-2 text-xs dark:bg-rose-950/30">
              <p>Change from Enrolled to {STATUS_LABEL[leaving]}? The fee details stay saved.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => (run(() => setStatus(lead.id, leaving)), setLeaving(null), setAskFee(false))} className="h-8 rounded-md bg-rose-600 px-3 font-medium text-white hover:bg-rose-700">Yes, change</button>
                <button type="button" onClick={() => setLeaving(null)} className="hover:bg-muted h-8 rounded-md border px-3 font-medium">Keep Enrolled</button>
              </div>
            </div>
          ) : null}
          {askFee ? (
            <FeeForm lead={lead} title="Course fee" referral={referral} done={() => setAskFee(false)} />
          ) : lead.status === "Enrolled" && (lead.course_fee || lead.fee_due) ? (
            <button type="button" onClick={() => setAskFee(true)} title="Edit fee" className="mt-2 block w-64 text-left">
              <FeeCard total={lead.course_fee ?? lead.fee_due ?? 0} paid={Math.max(0, (lead.course_fee ?? 0) - (lead.fee_due ?? 0))} pending={lead.fee_due ?? 0} />
            </button>
          ) : lead.status === "Enrolled" ? (
            <button type="button" onClick={() => setAskFee(true)} className="mt-2 block h-8 w-64 rounded-md border border-dashed text-xs font-medium hover:bg-muted">+ Add course fee</button>
          ) : null}
          {!(CLOSED_STATUSES as readonly string[]).includes(lead.status) ? <FollowUp lead={lead} run={run} /> : null}
      </td>
      <td className={cell}>
        {editNote ? (
          <div className="flex items-start gap-1">
            <textarea
              value={note}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add a note"
              aria-label={`Note for ${lead.name}`}
              rows={2}
              className="border-input bg-background w-48 resize-y rounded-md border px-2 py-1 text-sm"
            />
            <button
              type="button"
              disabled={pending || (!note.trim() && !lead.admin_note)}
              // closes only if the save worked, so typed text is never lost
              onClick={() => run(async () => { await setNote(lead.id, note); setEditNote(!note.trim()) })}
              aria-label="Save note"
              title="Save note"
              className="hover:bg-muted inline-grid size-8 place-items-center rounded-md border disabled:opacity-40"
            >
              <Save className="size-4" />
            </button>
            {lead.admin_note ? (
              <button type="button" onClick={() => (setNoteText(lead.admin_note ?? ""), setEditNote(false))} aria-label="Cancel" title="Cancel" className="hover:bg-muted inline-grid size-8 place-items-center rounded-md border">
                <X className="size-4" />
              </button>
            ) : null}
          </div>
        ) : (
          <div className="flex w-56 items-start gap-1">
            <p className="min-w-0 flex-1 text-sm break-words whitespace-pre-wrap">{note.trim()}</p>
            <button type="button" onClick={() => setEditNote(true)} aria-label="Edit note" title="Edit note" className="hover:bg-muted rounded p-1">
              <Pencil className="size-3.5" />
            </button>
          </div>
        )}
        {lead.status === "Enrolled" ? <EnrolledCourses lead={lead} courseOptions={courseOptions} run={run} /> : null}
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </td>
      <td className={cell}>
        <a
          href={`https://wa.me/${digits}`}
          target="_blank"
          rel="noreferrer"
          onClick={() => run(() => touchContact(lead.id, "message"))}
          className="hover:bg-muted inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm whitespace-nowrap transition-colors"
        >
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
        {lead.messaged_at ? <p className="text-muted-foreground mt-1 text-xs whitespace-nowrap">{lastMessaged(lead.messaged_at)}</p> : null}
        <button
          disabled={pending}
          onClick={() => (sureDel ? run(() => deleteLead(lead.id)) : setSureDel(true))}
          onBlur={() => setSureDel(false)}
          title={sureDel ? "Tap again to delete" : "Delete lead"}
          aria-label={sureDel ? "Tap again to delete" : "Delete lead"}
          className={`ml-2 inline-grid size-8 place-items-center rounded-md border align-top transition-colors ${sureDel ? "border-red-600 bg-red-600 text-white hover:bg-red-700" : "border-red-200 text-red-600 hover:bg-red-50"}`}
        >
          <Trash2 className="size-4" />
        </button>
      </td>
    </tr>
  )
}

/** Referred lead: who referred, and whether their reward can be given yet. All rules: rewardState in lib/referral. */
function RewardLine({ lead, referral, openFee }: { lead: LeadItem; referral: Referral; openFee: () => void }) {
  const [sure, setSure] = useState(false)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const who = lead.referrer!
  const st = rewardState(lead, lead.referrer_rewards ?? 0, referral.cap)
  const give = () =>
    start(async () => {
      setError(null)
      try {
        await markRewardGiven(lead.id)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't save")
      }
      setSure(false)
    })
  const link = "underline underline-offset-2"
  return (
    <div className="mt-1 flex flex-col gap-1 text-xs">
      <p className="inline-flex items-center gap-1 text-emerald-800 dark:text-emerald-200">
        <Gift className="size-3.5" /> Referred by {who.name} (CDG-{String(who.code).padStart(4, "0")}){referral.friend ? `, ${referral.friend}% off` : ""}
      </p>
      <p className="text-muted-foreground">
        {st.kind === "given" && <span className="font-medium text-emerald-700 dark:text-emerald-300">Reward of ₹{(lead.referral_reward ?? 0).toLocaleString("en-IN")} given {dayLabel(st.on)}</span>}
        {st.kind === "not_joined" && "Reward: after the friend joins (Enrolled)"}
        {st.kind === "no_fee" && <>Reward: <button type="button" onClick={openFee} className={link}>add the course fee</button> first</>}
        {st.kind === "no_reward" && "No reward (0% when the fee was entered)"}
        {st.kind === "waiting" && <>Reward ₹{(lead.referral_reward ?? 0).toLocaleString("en-IN")}: friend paid {st.paidPct}%, needs {REWARD_PAID_PERCENT}% · <button type="button" onClick={openFee} className={link}>update fee</button></>}
        {st.kind === "limit" && `No reward: ${who.name} already got ${st.cap} rewards (limit in Settings)`}
      </p>
      {st.kind === "ready" ? (
        sure ? (
          <span className="flex flex-wrap gap-1">
            <button type="button" disabled={pending} onClick={give} className="h-7 rounded-md bg-rose-600 px-2 font-medium text-white hover:bg-rose-700 disabled:opacity-50">
              Yes, ₹{st.amount.toLocaleString("en-IN")} given to {who.name}
            </button>
            <button type="button" onClick={() => setSure(false)} className="hover:bg-muted h-7 rounded-md border px-2">Cancel</button>
          </span>
        ) : (
          <button type="button" onClick={() => setSure(true)} className="h-7 self-start rounded-md border border-emerald-300 bg-emerald-50 px-2 font-medium text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-100">
            Mark ₹{st.amount.toLocaleString("en-IN")} reward given to {who.name}
          </button>
        )
      ) : null}
      {error ? <p className="text-destructive">{error}</p> : null}
    </div>
  )
}

/** Next-call date under the status. Red when it is today or overdue. */
export function FollowUp({ lead, run }: { lead: LeadItem; run: (fn: () => Promise<void>) => void }) {
  const today = istDatePlus(0)
  const day = lead.follow_up_on ?? ""
  const late = !!day && day <= today
  return (
    <div className="mt-2 flex w-44 flex-col gap-1 text-xs">
      {lead.status === "Join Later" && lead.called_at ? <p className="text-muted-foreground">Contacted {dayLabel(lead.called_at)}</p> : null}
      <label className={`flex items-center gap-1 font-medium ${late ? "text-rose-700 dark:text-rose-300" : "text-muted-foreground"}`}>
        <CalendarClock className="size-3.5" /> {day ? (day < today ? `Call was due ${dayLabel(day)}` : day === today ? "Call today" : lead.status === "Join Later" ? "Joining date" : "Next call") : "No call date"}
      </label>
      <input
        key={day}
        type="date"
        defaultValue={day}
        onChange={(e) => (!e.target.value || e.target.value >= today) && run(() => setFollowUp(lead.id, e.target.value))}
        aria-label={`Next call date for ${lead.name}`}
        className={`${field} h-8 ${late ? "border-rose-400" : ""}`}
      />
      <span className="flex gap-1">
        {(lead.status === "Join Later" ? [30, 60, 90] : [1, 3, 7]).map((n) => (
          <button key={n} type="button" onClick={() => run(() => setFollowUp(lead.id, istDatePlus(n)))} className="hover:bg-muted h-7 flex-1 rounded-md border whitespace-nowrap">
            {n === 1 ? "Tomorrow" : n >= 30 ? `${n / 30} mon` : `${n} days`}
          </button>
        ))}
      </span>
    </div>
  )
}

const rs = (n: number) => `₹${n.toLocaleString("en-IN")}`

/** Total / Paid / Pending tiles. */
export function FeeCard({ total, paid, pending }: { total: number; paid: number; pending: number }) {
  return (
    <dl className="grid grid-cols-3 overflow-hidden rounded-md border text-xs tabular-nums">
      {([["Total fee", total, ""], ["Paid", paid, "text-emerald-700 dark:text-emerald-400"], ["Pending", pending, pending ? "text-rose-600" : ""]] as const).map(([label, n, tone], i) => (
        <div key={label} className={`px-2 py-1.5 ${i ? "border-l" : ""}`}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={`font-semibold ${tone}`}>{rs(n)}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Total fee + paid; pending is worked out. Saving with no total clears the fee. */
export function FeeForm({ lead, title, done, referral = NO_REFERRAL }: { lead: LeadItem; title: string; done: () => void; referral?: Referral }) {
  const startTotal = lead.course_fee ?? lead.fee_due ?? 0
  const [courseFee, setCourseFee] = useState(startTotal ? String(startTotal) : "")
  const [paidIn, setPaidIn] = useState(startTotal ? String(startTotal - Math.min(lead.fee_due ?? 0, startTotal)) : "")
  const [date, setDate] = useState(lead.fee_remind_on ?? istDatePlus(15))
  const isRef = !!lead.referrer
  const locked = !!lead.reward_given_at // reward given: course fee can't change any more
  const [base, setBase] = useState<number | null>(null) // fee before the friend's discount, after "Take X% off"
  const p = referral.friend
  const cf = Number(courseFee) || 0
  const paidNum = Number(paidIn) || 0
  const due = Math.max(0, cf - paidNum)
  const paid = paidSoFar(cf, due)
  const reward = Math.round((cf * referral.reward) / 100)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const save = () =>
    start(async () => {
      setError(null)
      try {
        if (paidNum > cf) throw new Error("Paid can't be more than the total fee")
        await setFee(lead.id, cf ? due : null, date, cf || isRef ? cf : undefined)
        done()
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't save")
      }
    })

  return (
    <div className="mt-2 flex w-64 flex-col gap-2 rounded-md border p-2">
      <p className="text-xs font-medium">{title}</p>
      {isRef ? (
        <div className="flex flex-col gap-1 rounded-md bg-emerald-50 p-2 text-xs text-emerald-950 dark:bg-emerald-900/30 dark:text-emerald-100">
          <p className="flex items-center gap-1 font-medium"><Gift className="size-3.5" /> Referred by {lead.referrer!.name}{p ? `: ${p}% off` : ""}</p>
          {locked ? (
            <p>Reward already given, so the total fee is locked.</p>
          ) : !p ? null : base === null ? (
            <button type="button" disabled={!cf} onClick={() => (setBase(cf), setCourseFee(String(cf - Math.round((cf * p) / 100))))} className="h-7 rounded-md border border-emerald-300 bg-white font-medium hover:bg-emerald-100 disabled:opacity-50 dark:bg-transparent">
              Take {p}% off the total
            </button>
          ) : (
            <p className="tabular-nums">
              {rs(base)} − {p}% = {rs(cf)} ·{" "}
              <button type="button" onClick={() => (setCourseFee(String(base)), setBase(null))} className="underline underline-offset-2">undo</button>
            </p>
          )}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Total fee ₹</span>
          <input type="number" inputMode="numeric" min={0} value={courseFee} disabled={locked} onChange={(e) => (setCourseFee(e.target.value), setBase(null))} placeholder="Full fee" aria-label="Total course fee in rupees" className={`${field} h-8 w-full`} />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Paid ₹</span>
          <input type="number" inputMode="numeric" min={0} value={paidIn} onChange={(e) => setPaidIn(e.target.value)} placeholder="0" aria-label="Fee paid in rupees" className={`${field} h-8 w-full`} />
        </label>
      </div>
      {cf ? <FeeCard total={cf} paid={Math.min(paidNum, cf)} pending={due} /> : null}
      {isRef && cf ? (
        <p className="text-muted-foreground text-xs tabular-nums">
          {lead.reward_given_at
            ? "Reward given"
            : referral.reward
            ? `Reward for ${lead.referrer!.name}: ${rs(reward)} (${referral.reward}%), ${paid.paidPct >= REWARD_PAID_PERCENT ? "unlocked once you save" : `unlocks at ${REWARD_PAID_PERCENT}% paid`}`
            : `No reward for ${lead.referrer!.name} (0% in Settings)`}
        </p>
      ) : null}
      {due ? (
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted-foreground">Remind about pending fee on</span>
          <span className="flex gap-1">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`${field} h-8 flex-1`} />
            <button type="button" onClick={() => setDate(istDatePlus(15))} className="hover:bg-muted h-8 rounded-md border px-2 whitespace-nowrap">15 days</button>
          </span>
        </label>
      ) : null}
      {error ? <p className="text-destructive text-xs">{error}</p> : null}
      <div className="flex gap-2">
        <button type="button" disabled={pending} onClick={save} className="bg-primary text-primary-foreground hover:bg-primary/90 h-8 rounded-md px-3 text-xs font-medium disabled:opacity-50">Save</button>
        <button type="button" disabled={pending} onClick={done} className="hover:bg-muted h-8 rounded-md border px-3 text-xs font-medium">{lead.fee_due || isRef ? "Cancel" : "Skip"}</button>
      </div>
    </div>
  )
}

function askedCourses(lead: LeadItem) {
  return lead.courses?.map((c) => c.name ?? "").filter(Boolean) ?? (lead.course ? [lead.course] : [])
}

/** Under the name, after the admin saved: what the student joined and what they dropped. */
function JoinedSummary({ lead }: { lead: LeadItem }) {
  const joined = lead.enrolled_courses ?? []
  const dropped = askedCourses(lead).filter((c) => !joined.includes(c))
  return (
    <div className="mt-1 space-y-0.5 text-xs">
      {joined.length ? (
        <div className="flex flex-wrap gap-1">
          {joined.map((c) => (
            <span key={c} className="rounded-md border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100">{c}</span>
          ))}
        </div>
      ) : null}
      {dropped.length ? (
        <div className="flex flex-wrap gap-1">
          {dropped.map((c) => (
            <span key={c} title="Not joined" className="bg-muted text-muted-foreground rounded-md border px-1.5 py-0.5 line-through">{c}</span>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Which courses the student really joined: ticks for what they asked for (plus any added), a small search list to add another, then Save. */
function EnrolledCourses({ lead, courseOptions, run }: { lead: LeadItem; courseOptions: string[]; run: (fn: () => Promise<void>) => void }) {
  const asked = askedCourses(lead)
  const saved = lead.enrolled_courses
  const [picked, setPicked] = useState<string[]>(saved ?? asked)
  const [extra, setExtra] = useState("")
  const [editing, setEditing] = useState(!saved)
  const list = [...new Set([...asked, ...(saved ?? []), ...picked])]
  const changed = !saved || [...picked].sort().join("|") !== [...saved].sort().join("|")
  const add = (name: string) => {
    name = name.trim()
    if (name && !picked.includes(name)) setPicked([...picked, name])
    setExtra("")
  }
  const matches = extra.trim() ? courseOptions.filter((c) => c.toLowerCase().includes(extra.trim().toLowerCase()) && !picked.includes(c)) : []
  if (!editing && saved)
    return (
      <div className="mt-2 flex w-48 items-start gap-1 text-xs">
        <div className="flex flex-1 flex-wrap gap-1">
          <span className="w-full font-medium">Joined</span>
          {saved.length ? saved.map((c) => (
            <span key={c} className="rounded-md border border-emerald-300 bg-emerald-100 px-1.5 py-0.5 text-emerald-950 dark:bg-emerald-900/40 dark:text-emerald-100">{c}</span>
          )) : <span className="text-muted-foreground">None</span>}
        </div>
        <button type="button" onClick={() => (setPicked(saved), setEditing(true))} aria-label="Edit joined courses" title="Edit" className="hover:bg-muted rounded p-1">
          <Pencil className="size-3.5" />
        </button>
      </div>
    )
  return (
    <div className="mt-2 w-48 rounded-md border p-2 text-xs">
      <p className="mb-1 font-medium">Joined courses</p>
      {list.map((c) => (
        <label key={c} className="flex items-center gap-2 py-0.5">
          <input type="checkbox" checked={picked.includes(c)} onChange={(e) => setPicked(e.target.checked ? [...picked, c] : picked.filter((x) => x !== c))} />
          <span className={picked.includes(c) ? "" : "text-muted-foreground line-through"}>{c}</span>
        </label>
      ))}
      <div className="mt-1 flex gap-1">
        <input
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add(extra))}
          placeholder="Add another course"
          className="h-7 min-w-0 flex-1 rounded border px-2"
        />
        <button type="button" onClick={() => add(extra)} className="hover:bg-muted h-7 rounded border px-2 font-medium">Add</button>
      </div>
      {matches.length ? (
        <ul className="bg-background mt-1 max-h-32 overflow-y-auto rounded border">
          {matches.map((c) => (
            <li key={c}>
              <button type="button" onClick={() => add(c)} className="hover:bg-muted w-full px-2 py-1 text-left">{c}</button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-2 flex gap-1">
        <button type="button" onClick={() => (changed ? run(() => setEnrolledCourses(lead.id, picked)) : null, setEditing(false))} className="h-7 flex-1 rounded bg-emerald-600 font-medium text-white hover:bg-emerald-700">Save</button>
        {saved ? <button type="button" onClick={() => setEditing(false)} className="hover:bg-muted h-7 rounded border px-2 font-medium">Cancel</button> : null}
      </div>
    </div>
  )
}
