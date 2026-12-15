"use client"

import { useMemo, useState, useTransition } from "react"
import { Check, Send } from "lucide-react"

import { dayLabel, waLink } from "@/lib/reminders"
import { STATUS_LABEL, type LeadStatus } from "@/lib/types"
import { TONE } from "../leads/lead-row"
import { markRecontacted } from "../leads/actions"

export type OldLead = { id: string; name: string; phone: string; course: string | null; courses: { name?: string }[] | null; status: LeadStatus; created_at: string; recontacted_at: string | null }

function courseNames(l: OldLead) {
  const n = (l.courses ?? []).map((c) => c.name).filter((x): x is string => !!x)
  return n.length ? n : l.course ? [l.course] : []
}
const FIELD = "border-input bg-background h-9 rounded-md border px-2 text-sm"
const DEFAULT_TEXT = "Hi {name}, a new {course} batch is starting soon at CAD Desk Guwahati, Noonmati. Seats are limited. Reply here or call +91 86382 70013 to book your seat."

export function OldLeadsTable({ leads }: { leads: OldLead[] }) {
  const [course, setCourse] = useState("")
  const [text, setText] = useState(DEFAULT_TEXT)
  const [showSent, setShowSent] = useState(false)
  const options = useMemo(() => [...new Set(leads.flatMap(courseNames))].sort(), [leads])
  const rows = leads.filter((l) => (!course || courseNames(l).includes(course)) && (showSent || !l.recontacted_at))
  const waiting = leads.filter((l) => !l.recontacted_at && (!course || courseNames(l).includes(course))).length

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 rounded-xl border p-4 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">New batch of</span>
          <select value={course} onChange={(e) => setCourse(e.target.value)} className={FIELD}>
            <option value="">All courses</option>
            {options.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <span className="text-muted-foreground text-xs tabular-nums">{waiting} not messaged yet</span>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Message</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={700} className="border-input bg-background rounded-md border px-2 py-1.5 text-sm" />
          <span className="text-muted-foreground text-xs">{"{name}"} becomes their first name, {"{course}"} the course. Add the start date or batch time if you know it.</span>
        </label>
      </div>

      <div className="overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between gap-2 border-b p-3 text-sm">
          <span className="text-muted-foreground tabular-nums">{rows.length} shown</span>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" role="switch" checked={showSent} onChange={(e) => setShowSent(e.target.checked)} className="accent-primary size-4" />
            Show people already messaged
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-muted text-muted-foreground text-xs">
              <tr>
                {["Student", "Status", "Enquired", "New batch message"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => <Row key={l.id} lead={l} course={course} text={text} />)}
              {!rows.length ? (
                <tr>
                  <td colSpan={4} className="text-muted-foreground p-8 text-center">{leads.length ? "Everyone here has been messaged" : "No old leads yet"}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Row({ lead, course, text }: { lead: OldLead; course: string; text: string }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const names = courseNames(lead)
  const c = course || names[0] || "CAD"
  const first = lead.name.trim().split(/\s+/)[0] ?? lead.name
  const message = text.replaceAll("{name}", first).replaceAll("{course}", c)

  return (
    <tr className={`border-t ${pending ? "opacity-60" : ""}`}>
      <td className="px-3 py-3">
        <p className="font-medium">{lead.name}</p>
        <p className="text-muted-foreground line-clamp-1 text-xs">{names.join(", ") || "No course chosen"}</p>
      </td>
      <td className="px-3 py-3">
        <span className={`rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[lead.status]}`}>{STATUS_LABEL[lead.status]}</span>
      </td>
      <td className="px-3 py-3 whitespace-nowrap tabular-nums">{dayLabel(lead.created_at)}</td>
      <td className="px-3 py-3">
        {lead.recontacted_at ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">
            <Check className="size-3.5" /> Sent {dayLabel(lead.recontacted_at)}
          </span>
        ) : (
          <a
            href={waLink(lead.phone, message)}
            target="_blank"
            rel="noreferrer"
            onClick={() => start(() => markRecontacted(lead.id).catch((e) => setError(e instanceof Error ? e.message : "Couldn't save")))}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-2.5 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-emerald-700"
          >
            <Send className="size-4" /> Send on WhatsApp
          </a>
        )}
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </td>
    </tr>
  )
}
