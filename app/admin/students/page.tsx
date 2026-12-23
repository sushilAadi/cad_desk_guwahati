import type { Metadata } from "next"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { STUDENT_FIELDS, type Student } from "@/lib/student"
import { StudentsTable } from "./students-table"

export const metadata: Metadata = { title: "Students | Admin" }
export const dynamic = "force-dynamic"

export default async function StudentsPage() {
  const db = getSupabaseAdmin()
  const { data, error } = db
    ? await db.from("students").select(STUDENT_FIELDS).order("updated_at", { ascending: false }).limit(1000)
    : { data: [], error: null }

  const { data: withPin } = db ? await db.from("students").select("id").not("pin_hash", "is", null) : { data: [] }
  const pinIds = (withPin ?? []).map((s) => s.id as string)

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Students</h1>
        <p className="text-muted-foreground text-sm">
          Student logins, made by the students themselves on WhatsApp. You only decide internships and job referrals.
        </p>
      </div>
      {error ? <p className="text-destructive text-sm">Couldn&apos;t load students ({error.message})</p> : <StudentsTable students={(data ?? []) as Student[]} pinIds={pinIds} />}
    </div>
  )
}
