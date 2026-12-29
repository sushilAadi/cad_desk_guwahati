import type { Metadata } from "next"
import Link from "next/link"

import { getNumber } from "@/lib/flags"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import type { LeadItem } from "../leads/lead-row"
import { CLOSED_STATUSES } from "@/lib/followup"
import { CallsTable } from "./calls-table"
import { RemindersTable } from "./reminders-table"

export const metadata: Metadata = { title: "Reminders | Admin" }
export const dynamic = "force-dynamic"

const COLS = "id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, source_page, status, admin_note, escalation_note, created_at, class_reminded_at, fee_due, fee_remind_on, fee_reminded_at, class_reminder_count, fee_reminder_count, fee_paid_at, fee_paid_amount"

export default async function RemindersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const calls = (await searchParams).tab === "calls"
  const db = getSupabaseAdmin()
  const [{ data, error }, gapDays, later] = await Promise.all([
    db
      ? db
          .from("enquiries")
          .select(COLS)
          .or("status.eq.Enrolled,fee_due.not.is.null")
          .order("name")
          .limit(1000)
      : Promise.resolve({ data: [], error: null }),
    getNumber("class_reminder_gap_days"),
    // open leads with a next-call date, soonest first (e.g. "will join next month")
    db
      ? db
          .from("enquiries")
          .select(`${COLS}, follow_up_on`)
          .not("follow_up_on", "is", null)
          .not("status", "in", `(${CLOSED_STATUSES.map((s) => `"${s}"`).join(",")})`)
          .order("follow_up_on")
          .limit(1000)
      : Promise.resolve({ data: [], error: null }),
  ])

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Reminders</h1>
        <p className="text-muted-foreground text-sm">
          {calls
            ? "People to call on a later date, soonest first. To add someone: on Leads, set Status to Call back later and pick the date."
            : "Students who are learning now (status Enrolled), plus anyone who still owes a fee, even after the course is Completed. Tap a button: WhatsApp opens with the message ready, you press send."}
        </p>
      </div>
      <nav aria-label="Reminder type" className="flex gap-4 border-b">
        {[
          { href: "/admin/reminders", label: "Class and fees", on: !calls },
          { href: "/admin/reminders?tab=calls", label: `Calls / joining later (${later.data?.length ?? 0})`, on: calls },
        ].map((t) => (
          <Link key={t.href} href={t.href} aria-current={t.on ? "page" : undefined} className={`-mb-px border-b-2 px-1 py-2 text-sm font-medium ${t.on ? "border-primary" : "text-muted-foreground hover:text-foreground border-transparent"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      {(calls ? later.error : error) ? (
        <p className="text-destructive text-sm">Couldn&apos;t load students ({(calls ? later.error : error)!.message})</p>
      ) : calls ? (
        <CallsTable leads={(later.data ?? []) as LeadItem[]} />
      ) : (
        <RemindersTable students={(data ?? []) as LeadItem[]} gapDays={gapDays} />
      )}
    </div>
  )
}
