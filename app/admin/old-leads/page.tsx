import type { Metadata } from "next"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { OldLeadsTable, type OldLead } from "./old-leads-table"

export const metadata: Metadata = { title: "Old leads | Admin" }
export const dynamic = "force-dynamic"

const MIN_AGE_DAYS = 14 // give a fresh lead time before it counts as old

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString()

export default async function OldLeadsPage() {
  const db = getSupabaseAdmin()
  const before = daysAgo(MIN_AGE_DAYS)
  const [{ data, error }, { data: joined }] = db
    ? await Promise.all([
        db.from("enquiries").select("id, name, phone, course, courses, status, created_at, recontacted_at").in("status", ["Lost", "No Answer"]).lt("created_at", before).order("created_at", { ascending: false }).limit(1000),
        db.from("enquiries").select("phone").in("status", ["Enrolled", "Completed"]).limit(5000),
      ])
    : [{ data: [], error: null }, { data: [] }]

  // someone who joined through another enquiry is not an old lead
  const students = new Set((joined ?? []).map((j) => j.phone))
  const leads = ((data ?? []) as OldLead[]).filter((l) => !students.has(l.phone))

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Old leads</h1>
        <p className="text-muted-foreground text-sm">
          People marked Not interested or No answer, at least {MIN_AGE_DAYS} days ago, who never joined. When a new batch starts, pick the course, write the message once, then tap Send for each person. WhatsApp opens with the message ready, you press send. Each person gets this message only once.
        </p>
      </div>
      {error ? <p className="text-destructive text-sm">Couldn&apos;t load leads ({error.message})</p> : <OldLeadsTable leads={leads} />}
    </div>
  )
}
