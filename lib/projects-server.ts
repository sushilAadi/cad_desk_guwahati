import "server-only"

import { cache } from "react"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { PROJECTS, type Project } from "@/lib/projects"

export const PROJECT_BUCKET = "projects"

export interface ProjectRow {
  id: string
  slug: string
  title: string
  category: string
  summary: string
  facts: { label: string; value: string }[]
  software: string[]
  shots: { path: string; title: string; w: number; h: number }[]
  model: string | null
  sort_order: number
  is_visible: boolean
}

/** Address anyone can open for a file in the projects folder. */
export const fileUrl = (path: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PROJECT_BUCKET}/${path}`

/** Projects added in the admin page, in their order, then the built-in ones. Only the built-in ones if the table is missing or unreachable. */
export const getProjects = cache(async (): Promise<Project[]> => {
  const { data } = (await getSupabaseAdmin()?.from("projects").select("*").eq("is_visible", true).order("sort_order")) ?? { data: null }
  const added = ((data ?? []) as ProjectRow[])
    .filter((r) => r.shots.length)
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      category: r.category,
      summary: r.summary,
      facts: r.facts,
      software: r.software,
      model: r.model ? fileUrl(r.model) : undefined,
      shots: r.shots.map((s) => ({ file: s.path, title: s.title || r.title, w: s.w, h: s.h, src: fileUrl(s.path) })),
    }))
  return [...added, ...PROJECTS]
})

export const findProject = async (slug: string) => (await getProjects()).find((p) => p.slug === slug)
