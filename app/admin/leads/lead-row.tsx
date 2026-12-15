"use client"

import { useState, useTransition } from "react"
import { Check, MessageCircle, Phone, PhoneCall, Send } from "lucide-react"

import { LEAD_STATUSES, STATUS_LABEL, type LeadStatus } from "@/lib/types"

import { setContacted, setNote, setStatus } from "./actions"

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
  request_type: "enquiry" | "register"
  status: LeadStatus
  called_at: string | null
  messaged_at: string | null
  admin_note: string | null
  escalation_note: string | null
  created_at: string
}

const STATUS_TONE: Partial<Record<LeadStatus, string>> = {
  New: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100",
  Enrolled: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100",
  Lost: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-100",
  "Wrong Number": "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-100",
}

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })

export function LeadRow({ lead }: { lead: LeadItem }) {
  const [pending, start] = useTransition()
  const [note, setNoteText] = useState(lead.admin_note ?? "")
  const [error, setError] = useState<string | null>(null)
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

  return (
    <li className={`flex flex-col gap-3 p-4 lg:flex-row lg:items-start lg:gap-6 ${pending ? "opacity-60" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-base font-semibold">{lead.name}</p>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${lead.request_type === "register" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
            {lead.request_type === "register" ? "Registration" : "Enquiry"}
          </span>
          <span className="text-muted-foreground text-xs">{lead.channel} &middot; {when(lead.created_at)}</span>
        </div>
        <p className="mt-1 text-sm">{courses}</p>
        <p className="text-muted-foreground mt-0.5 text-xs">
          +{digits}
          {lead.qualification ? ` · ${lead.qualification}` : ""}
          {lead.batch_time ? ` · ${lead.batch_time}` : ""}
          {lead.email ? ` · ${lead.email}` : ""}
        </p>
        {message ? <p className="bg-muted/50 mt-2 rounded-md p-2 text-sm">&ldquo;{message}&rdquo;</p> : null}
        <textarea
          value={note}
          onChange={(e) => setNoteText(e.target.value)}
          onBlur={() => note !== (lead.admin_note ?? "") && run(() => setNote(lead.id, note))}
          placeholder="Your notes (saved when you click away)"
          rows={1}
          className="border-input bg-background mt-2 w-full resize-y rounded-md border px-3 py-1.5 text-sm"
        />
        {error ? <p className="text-destructive mt-1 text-xs">{error}</p> : null}
      </div>

      <div className="flex flex-col gap-2 lg:w-72">
        <select
          value={lead.status}
          onChange={(e) => run(() => setStatus(lead.id, e.target.value as LeadStatus))}
          className={`h-9 rounded-md border px-2 text-sm font-medium ${STATUS_TONE[lead.status] ?? "bg-background"}`}
          aria-label="Status"
        >
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <Tick done={!!lead.called_at} at={lead.called_at} icon={<PhoneCall className="size-4" />} label="Called" onToggle={(d) => run(() => setContacted(lead.id, "called", d))} />
          <Tick done={!!lead.messaged_at} at={lead.messaged_at} icon={<Send className="size-4" />} label="Messaged" onToggle={(d) => run(() => setContacted(lead.id, "messaged", d))} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <a href={`tel:+${digits}`} className="hover:bg-muted flex h-9 items-center justify-center gap-1.5 rounded-md border text-sm">
            <Phone className="size-4" /> Call
          </a>
          <a href={`https://wa.me/${digits}`} target="_blank" rel="noreferrer" className="hover:bg-muted flex h-9 items-center justify-center gap-1.5 rounded-md border text-sm">
            <MessageCircle className="size-4" /> WhatsApp
          </a>
        </div>
      </div>
    </li>
  )
}

function Tick({ done, at, icon, label, onToggle }: { done: boolean; at: string | null; icon: React.ReactNode; label: string; onToggle: (done: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(!done)}
      title={done ? `${label} ${at ? when(at) : ""} — click to undo` : `Mark as ${label.toLowerCase()}`}
      className={`flex h-auto min-h-9 flex-col items-center justify-center rounded-md border px-2 py-1 text-sm transition-colors ${
        done ? "border-emerald-600 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-100" : "hover:bg-muted"
      }`}
    >
      <span className="flex items-center gap-1.5">{done ? <Check className="size-4" /> : icon} {done ? label : `Not ${label.toLowerCase()}`}</span>
      {done && at ? <span className="text-[11px] opacity-75">{when(at)}</span> : null}
    </button>
  )
}
