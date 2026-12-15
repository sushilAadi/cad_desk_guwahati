import type { Metadata } from "next"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import type { UniversityRow } from "@/lib/universities"

import { UniversityManager } from "./university-manager"

export const metadata: Metadata = { title: "Universities | Admin" }
export const dynamic = "force-dynamic"

export default async function UniversitiesAdminPage() {
  const db = getSupabaseAdmin()
  const { data } = db ? await db.from("universities").select("*").order("sort_order") : { data: [] }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Universities</h1>
        <p className="text-muted-foreground text-sm">
          The &ldquo;Trusted by Assam&apos;s universities&rdquo; strip on the home page. Images are converted to WebP automatically.
        </p>
      </div>
      <UniversityManager rows={(data ?? []) as UniversityRow[]} />
    </div>
  )
}
