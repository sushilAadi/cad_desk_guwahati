"use server"

import { revalidatePath } from "next/cache"

import { MAX_SHOTS } from "@/lib/project-formats"
import { PROJECTS } from "@/lib/projects"
import { PROJECT_BUCKET, type ProjectRow } from "@/lib/projects-server"
import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"

type Db = NonNullable<ReturnType<typeof getSupabaseAdmin>>

async function admin() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  return db
}

function refresh() {
  revalidatePath("/projects")
  revalidatePath("/projects/[slug]", "page")
  revalidatePath("/sitemap.xml")
  revalidatePath("/admin/projects")
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const FILE = /^[0-9a-f-]{36}\.(webp|jpg|gif|glb)$/

export type Failed = { ok: false; error: string }
const failed = (e: unknown): Failed => ({ ok: false, error: e instanceof Error ? e.message : "Something went wrong." })

/** One-time upload addresses. The browser sends the files straight to storage, because the website itself only accepts 4.5 MB. */
export async function prepareUploads(id: string | null, types: string[]): Promise<{ ok: true; id: string; files: { path: string; url: string }[] } | Failed> {
  try {
    const db = await admin()
    const folder = id ?? crypto.randomUUID()
    if (!UUID.test(folder) || types.length > MAX_SHOTS + 1 || types.some((t) => !["webp", "jpg", "gif", "glb"].includes(t))) return { ok: false, error: "These files can't be uploaded." }
    const files = await Promise.all(
      types.map(async (t) => {
        const path = `${folder}/${crypto.randomUUID()}.${t}`
        const { data, error } = await db.storage.from(PROJECT_BUCKET).createSignedUploadUrl(path)
        if (error) throw new Error(`Upload could not start: ${error.message}`)
        return { path, url: data.signedUrl }
      })
    )
    return { ok: true, id: folder, files }
  } catch (e) {
    return failed(e)
  }
}

export type ProjectInput = Pick<ProjectRow, "title" | "category" | "summary" | "facts" | "software" | "shots" | "model" | "is_visible">

async function freeSlug(db: Db, title: string) {
  const base = title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "project"
  const { data, error } = await db.from("projects").select("slug").like("slug", `${base}%`)
  if (error) throw new Error(error.message)
  const used = new Set([...PROJECTS, ...(data as { slug: string }[])].map((p) => p.slug))
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (!used.has(slug)) return slug
  }
}

/** Adds the project, or updates it when the id exists, then deletes files of this project that are no longer used. */
export async function saveProject(id: string, input: ProjectInput): Promise<{ ok: true } | Failed> {
  try {
    const db = await admin()
    if (!UUID.test(id)) return { ok: false, error: "Something went wrong. Reload the page." }
    const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max)
    const row = {
      title: text(input.title, 120),
      category: text(input.category, 40),
      summary: text(input.summary, 2000),
      facts: input.facts.map((f) => ({ label: text(f.label, 60), value: text(f.value, 200) })).filter((f) => f.label && f.value).slice(0, 12),
      software: input.software.map((s) => text(s, 40)).filter(Boolean).slice(0, 8),
      shots: input.shots.map((s) => ({ path: String(s.path), title: text(s.title, 80), w: Math.round(Number(s.w)), h: Math.round(Number(s.h)) })),
      model: input.model,
      is_visible: !!input.is_visible,
    }
    if (!row.title || !row.category) return { ok: false, error: "Please fill in the project name and type." }
    if (!row.shots.length || row.shots.length > MAX_SHOTS) return { ok: false, error: `Please add 1 to ${MAX_SHOTS} pictures.` }
    if (row.shots.some((s) => !(s.w > 0 && s.h > 0))) return { ok: false, error: "One picture has no size. Remove it and add it again." }

    // every file must really be in this project's folder
    const { data: stored, error: listError } = await db.storage.from(PROJECT_BUCKET).list(id, { limit: 1000 })
    if (listError) throw new Error(listError.message)
    const there = new Set(stored.map((f) => `${id}/${f.name}`))
    const used = [...row.shots.map((s) => s.path), ...(row.model ? [row.model] : [])]
    if (used.some((p) => !there.has(p) || !FILE.test(p.slice(id.length + 1)))) return { ok: false, error: "A file did not finish uploading. Please try again." }
    if (row.model && !row.model.endsWith(".glb")) return { ok: false, error: "The 3D file is not valid." }

    const { data: existing } = await db.from("projects").select("id").eq("id", id).maybeSingle()
    if (existing) {
      const { error } = await db.from("projects").update(row).eq("id", id)
      if (error) throw new Error(error.message)
    } else {
      const { data: first } = await db.from("projects").select("sort_order").order("sort_order").limit(1).maybeSingle()
      const { error } = await db.from("projects").insert({ id, slug: await freeSlug(db, row.title), ...row, sort_order: (first?.sort_order ?? 1) - 1 }) // newest first
      if (error) throw new Error(error.message)
    }
    const old = [...there].filter((p) => !used.includes(p))
    if (old.length) await db.storage.from(PROJECT_BUCKET).remove(old)
    refresh()
    return { ok: true }
  } catch (e) {
    return failed(e)
  }
}

export async function setVisible(id: string, visible: boolean) {
  const db = await admin()
  await db.from("projects").update({ is_visible: visible }).eq("id", id)
  refresh()
}

/** Swap places with the neighbour above (-1) or below (+1). */
export async function move(id: string, dir: -1 | 1) {
  const db = await admin()
  const { data } = await db.from("projects").select("id, sort_order").order("sort_order")
  if (!data) return
  const i = data.findIndex((r) => r.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= data.length) return
  await db.from("projects").update({ sort_order: data[j].sort_order }).eq("id", data[i].id)
  await db.from("projects").update({ sort_order: data[i].sort_order }).eq("id", data[j].id)
  refresh()
}

export async function deleteProject(id: string) {
  const db = await admin()
  const { error } = await db.from("projects").delete().eq("id", id)
  if (error) throw new Error(error.message)
  const { data } = await db.storage.from(PROJECT_BUCKET).list(id, { limit: 1000 })
  if (data?.length) await db.storage.from(PROJECT_BUCKET).remove(data.map((f) => `${id}/${f.name}`))
  refresh()
}
