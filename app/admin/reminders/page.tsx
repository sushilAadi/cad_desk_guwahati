import type { Metadata } from "next"

import { getNumber } from "@/lib/flags"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import type { LeadItem } from "../leads/lead-row"
import { RemindersTable } from "./reminders-table"

export const metadata: Metadata = { title: "Reminders | Admin" }
export const dynamic = "force-dynamic"

export default async function RemindersPage() {
  const db = getSupabaseAdmin()
  const [{ data, error }, gapDays] = await Promise.all([
    db
      ? db
          .from("enquiries")
          .select("id, name, phone, email, course, courses, qualification, batch_time, channel, request_type, source_page, status, admin_note, escalation_note, created_at, class_reminded_at, fee_due, fee_remind_on, fee_reminded_at, class_reminder_count, fee_reminder_count, fee_paid_at, fee_paid_amount")
          .or("status.eq.Enrolled,fee_due.not.is.null")
          .order("name")
          .limit(1000)
      : Promise.resolve({ data: [], error: null }),
    getNumber("class_reminder_gap_days"),
  ])

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Reminders</h1>
        <p className="text-muted-foreground text-sm">
          Students who are learning now (status Enrolled), plus anyone who still owes a fee, even after the course is Completed. Tap a button: WhatsApp opens with the message ready, you press send.
        </p>
      </div>
      {error ? <p className="text-destructive text-sm">Couldn&apos;t load students ({error.message})</p> : <RemindersTable students={(data ?? []) as LeadItem[]} gapDays={gapDays} />}
    </div>
  )
}
