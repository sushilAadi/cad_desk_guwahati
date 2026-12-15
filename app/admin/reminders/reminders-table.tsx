"use client"

import { useMemo, useState, useTransition } from "react"
import { BellRing, Check, Clock, IndianRupee, Phone, Search } from "lucide-react"

import { classText, dayLabel, feeText, istDatePlus, lastMessaged, nextClassReminder, waLink } from "@/lib/reminders"
import { STATUS_LABEL } from "@/lib/types"
import { FeeForm, TONE, type LeadItem } from "../leads/lead-row"
import { markFeePaid, recordReminder } from "../leads/actions"

const feeDue = (l: LeadItem, today: string) => !!(l.fee_due && l.fee_remind_on && l.fee_remind_on <= today)
const courseOf = (l: LeadItem) => l.courses?.map((c) => c.name).filter(Boolean).join(", ") || l.course || ""
const phoneText = (p: string) => {
  const d = p.replace(/\D/g, "").slice(-10)
  return `${d.slice(0, 5)} ${d.slice(5)}`
}

const BTN = "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors"
const CHIP = "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"
const CELL = "border-r border-b px-3 py-3 align-top last:border-r-0"
const HEAD = ["Student", "Phone", "Status", "Missed class", "Class reminders", "Pending fee", "Fee reminder", "Fee reminders", "Paid"]

export function RemindersTable({ students, gapDays }: { students: LeadItem[]; gapDays: number }) {
  const today = istDatePlus(0)
  const [q, setQ] = useState("")

  // fee due now first, then other pending fees, each by remind date (oldest first); then everyone else by name
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const digits = t.replace(/\D/g, "")
    const rank = (s: LeadItem) => (feeDue(s, today) ? 0 : s.fee_due ? 1 : 2)
    return students
      .filter((s) => !t || s.name.toLowerCase().includes(t) || courseOf(s).toLowerCase().includes(t) || (digits.length >= 3 && s.phone.includes(digits)))
      .sort((a, b) => rank(a) - rank(b) || (a.fee_remind_on ?? "9999").localeCompare(b.fee_remind_on ?? "9999") || a.name.localeCompare(b.name))
  }, [q, students, today])

  const due = students.filter((s) => feeDue(s, today)).length
  const pending = students.filter((s) => s.fee_due).length

  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Search</span>
          <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or course" className="border-input bg-background h-9 w-full rounded-md border pr-2 pl-9 text-sm" />
        </label>
        <span className={`${CHIP} bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100`}>{students.filter((s) => s.status === "Enrolled").length} learning</span>
        <span className={`${CHIP} bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100`}>{pending} fee pending</span>
        <span className={`${CHIP} ${due ? "bg-rose-600 text-white" : "bg-muted text-muted-foreground"}`}>{due} fee due now</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1280px] border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">Reminders</caption>
          <thead className="bg-muted text-muted-foreground text-xs">
            <tr>
              {HEAD.map((h) => (
                <th key={h} scope="col" className="border-r border-b px-3 py-2.5 font-medium whitespace-nowrap last:border-r-0">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => <Row key={s.id} lead={s} gapDays={gapDays} today={today} />)}
            {!rows.length ? (
              <tr>
                <td colSpan={HEAD.length} className="text-muted-foreground p-8 text-center">
                  {students.length ? "No students match" : "No enrolled students yet. Mark a lead Enrolled on the Leads page."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** "Sent 3×" bubble. */
function Count({ n = 0, last, tone }: { n?: number; last: string | null; tone: string }) {
  if (!n && last) n = 1 // sent before counting existed: at least once
  return (
    <div className="flex flex-col gap-1">
      <span className={`${CHIP} self-start tabular-nums ${n ? tone : "bg-muted text-muted-foreground"}`}>{n ? `Sent ${n}×` : "Not sent yet"}</span>
      {last ? <span className="text-muted-foreground text-xs whitespace-nowrap">{last}</span> : null}
    </div>
  )
}

/** One enrolled student. Buttons open WhatsApp with the text ready; the admin presses send. */
function Row({ lead, gapDays, today }: { lead: LeadItem; gapDays: number; today: string }) {
  const [pending, start] = useTransition()
  const [editFee, setEditFee] = useState(false)
  const [confirmPaid, setConfirmPaid] = useState(false)
  const record = (kind: "class" | "fee") => start(() => recordReminder(lead.id, kind).catch(() => {}))
  const next = nextClassReminder(lead.class_reminded_at, gapDays)
  const first = lead.name.split(" ")[0]
  const course = courseOf(lead)
  const due = feeDue(lead, today)

  return (
    <tr className={`hover:bg-muted/40 transition-colors ${due ? "bg-rose-50 dark:bg-rose-950/20" : "bg-background"} ${pending ? "opacity-60" : ""}`}>
      <td className={`${CELL} w-[260px] min-w-[260px]`}>
        <p className="font-medium">{lead.name}</p>
        <p className="text-muted-foreground line-clamp-2 text-xs" title={course}>{course || "No course chosen"}</p>
      </td>
      <td className={`${CELL} whitespace-nowrap`}>
        <a href={`tel:+91${lead.phone.replace(/\D/g, "").slice(-10)}`} className="inline-flex items-center gap-1.5 font-medium tabular-nums underline-offset-2 hover:underline">
          <Phone className="text-muted-foreground size-3.5" /> {phoneText(lead.phone)}
        </a>
      </td>
      <td className={CELL}>
        <span className={`rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[lead.status]}`}>{STATUS_LABEL[lead.status]}</span>
      </td>
      <td className={CELL}>
        {lead.status !== "Enrolled" ? (
          <span className="text-muted-foreground">-</span>
        ) : next ? (
          <span className={`${BTN} cursor-not-allowed bg-zinc-100 text-zinc-500 dark:bg-zinc-800`} aria-disabled title={`Reminders are ${gapDays} days apart (Settings)`}>
            <Clock className="size-4" /> Wait till {dayLabel(next)}
          </span>
        ) : (
          <a href={waLink(lead.phone, classText(first, course || "CAD Desk"))} target="_blank" rel="noreferrer" onClick={() => record("class")} className={`${BTN} bg-emerald-600 text-white hover:bg-emerald-700`}>
            <BellRing className="size-4" /> Send reminder
          </a>
        )}
      </td>
      <td className={CELL}>
        <Count n={lead.class_reminder_count} last={lead.class_reminded_at ? `last ${dayLabel(lead.class_reminded_at)}` : null} tone="bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100" />
      </td>
      <td className={CELL}>
        {editFee ? (
          <FeeForm lead={lead} title="Pending fee" done={() => setEditFee(false)} />
        ) : lead.fee_due ? (
          <div className="flex flex-col gap-1">
            <span className="text-base font-semibold tabular-nums">₹{lead.fee_due.toLocaleString("en-IN")}</span>
            <span className={`${CHIP} self-start ${due ? "bg-rose-600 text-white" : "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100"}`}>
              {due ? "Due now" : lead.fee_remind_on ? `Remind ${dayLabel(lead.fee_remind_on)}` : "Pending"}
            </span>
            <button type="button" onClick={() => setEditFee(true)} className="text-muted-foreground self-start text-xs underline underline-offset-2">Change</button>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <span className={`${CHIP} self-start bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100`}>{lead.fee_paid_at ? "Fee paid" : "No fee pending"}</span>
            <button type="button" onClick={() => setEditFee(true)} className="text-muted-foreground self-start text-xs underline underline-offset-2">Add pending fee</button>
          </div>
        )}
      </td>
      <td className={CELL}>
        {lead.fee_due ? (
          <a
            href={waLink(lead.phone, feeText(first, course || "CAD Desk", lead.fee_due, lead.fee_remind_on))}
            target="_blank"
            rel="noreferrer"
            onClick={() => record("fee")}
            className={`${BTN} ${due ? "bg-rose-600 text-white hover:bg-rose-700" : "border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-100"}`}
          >
            <IndianRupee className="size-4" /> Send reminder
          </a>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </td>
      <td className={CELL}>
        {lead.fee_due || lead.fee_reminder_count ? (
          <Count n={lead.fee_reminder_count} last={lead.fee_reminded_at ? lastMessaged(lead.fee_reminded_at).replace("Messaged ", "last ") : null} tone="bg-violet-100 text-violet-900 dark:bg-violet-900/40 dark:text-violet-100" />
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </td>
      <td className={CELL}>
        {lead.fee_due ? (
          confirmPaid ? (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => { await markFeePaid(lead.id); setConfirmPaid(false) })}
                className={`${BTN} bg-emerald-700 text-white hover:bg-emerald-800`}
              >
                <Check className="size-4" /> Yes, paid in full
              </button>
              <button type="button" onClick={() => setConfirmPaid(false)} className="text-muted-foreground self-start text-xs underline underline-offset-2">Cancel</button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmPaid(true)} className={`${BTN} border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-100`}>
              <Check className="size-4" /> Mark fully paid
            </button>
          )
        ) : lead.fee_paid_at ? (
          <div className="flex flex-col gap-1">
            <span className={`${CHIP} self-start bg-emerald-600 text-white`}><Check className="mr-1 size-3.5" /> Paid in full</span>
            <span className="text-xs whitespace-nowrap">
              {lead.fee_paid_amount ? `₹${lead.fee_paid_amount.toLocaleString("en-IN")} · ` : ""}{dayLabel(lead.fee_paid_at)}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">-</span>
        )}
      </td>
    </tr>
  )
}
