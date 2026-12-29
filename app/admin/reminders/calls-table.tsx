"use client"

import { useState, useTransition } from "react"
import { Phone } from "lucide-react"

import { WhatsAppIcon } from "@/components/icons/whatsapp"
import { waLink } from "@/lib/reminders"
import { STATUS_LABEL } from "@/lib/types"

import { touchContact } from "../leads/actions"
import { FollowUp, TONE, type LeadItem } from "../leads/lead-row"

const CELL = "border-r border-b px-3 py-3 align-top last:border-r-0"

export function CallsTable({ leads }: { leads: LeadItem[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[800px] border-separate border-spacing-0 text-left text-sm">
        <caption className="sr-only">Joining later</caption>
        <thead className="bg-muted text-muted-foreground text-xs">
          <tr>
            {["Student", "Joining date", "Status", "Note", "Contact"].map((h) => (
              <th key={h} scope="col" className="border-r border-b px-3 py-2.5 font-medium last:border-r-0">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((l) => <Row key={l.id} lead={l} />)}
          {!leads.length ? (
            <tr>
              <td colSpan={5} className="text-muted-foreground p-8 text-center">Nobody is joining later yet</td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}

function Row({ lead }: { lead: LeadItem }) {
  const [pending, start] = useTransition()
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
  const course = lead.courses?.map((c) => c.name).filter(Boolean).join(", ") || lead.course || "No course chosen"
  const btn = "hover:bg-muted inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm whitespace-nowrap"

  return (
    <tr className={pending ? "opacity-60" : ""}>
      <td className={`${CELL} w-[260px]`}>
        <p className="font-medium">{lead.name}</p>
        <p className="text-muted-foreground line-clamp-2 text-xs" title={course}>{course}</p>
      </td>
      <td className={CELL}>
        <FollowUp lead={lead} run={run} />
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </td>
      <td className={CELL}>
        <span className={`rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[lead.status]}`}>{STATUS_LABEL[lead.status]}</span>
      </td>
      <td className={`${CELL} max-w-64 break-words whitespace-pre-wrap`}>{lead.admin_note || "-"}</td>
      <td className={CELL}>
        <div className="flex gap-2">
          <a href={`tel:+${digits}`} onClick={() => run(() => touchContact(lead.id, "call"))} className={btn}>
            <Phone className="size-4" /> Call
          </a>
          <a href={waLink(lead.phone, "")} target="_blank" rel="noreferrer" onClick={() => run(() => touchContact(lead.id, "message"))} className={btn}>
            <WhatsAppIcon className="size-4" /> WhatsApp
          </a>
        </div>
      </td>
    </tr>
  )
}
