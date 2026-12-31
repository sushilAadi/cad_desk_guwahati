import type { Metadata } from "next"

import { fileUrl, type ProjectRow } from "@/lib/projects-server"
import { getSupabaseAdmin } from "@/lib/supabase/server"

import { ProjectManager } from "./project-manager"

export const metadata: Metadata = { title: "Projects | Admin" }
export const dynamic = "force-dynamic"

export default async function ProjectsAdminPage() {
  const { data, error } = (await getSupabaseAdmin()?.from("projects").select("*").order("sort_order")) ?? { data: null, error: { message: "Supabase is not configured" } }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Projects</h1>
        <p className="text-muted-foreground text-sm">Add student and client projects with pictures, GIFs or a 3D model. They show on the Projects page as soon as you save.</p>
      </div>
      {error ? (
        <p className="border-destructive/40 text-destructive rounded-xl border p-4 text-sm">
          The project list is not set up yet. Run the file supabase/migrations/20261231_projects.sql once in the Supabase SQL editor, then reload this page. ({error.message})
        </p>
      ) : (
        <ProjectManager rows={(data ?? []) as ProjectRow[]} base={fileUrl("")} />
      )}
    </div>
  )
}
