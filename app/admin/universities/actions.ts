"use server"

import { revalidatePath } from "next/cache"

import { toWebp } from "@/lib/image-webp"
import { getSupabaseAuth, isAdminEmail } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"

const BUCKET = "universities"

async function admin() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdminEmail(user?.email)) throw new Error("Not allowed")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  return db
}

function refresh() {
  revalidatePath("/")
  revalidatePath("/appreciation/[id]", "page")
  revalidatePath("/sitemap.xml")
  revalidatePath("/admin/universities")
}

async function upload(db: NonNullable<ReturnType<typeof getSupabaseAdmin>>, file: File, kind: "logo" | "letter", id: string) {
  const body = await toWebp(file, kind)
  // a fresh name each time so browsers and the CDN never show an old cached image
  const path = `${kind}s/${id}-${Date.now()}.webp`
  const { error } = await db.storage.from(BUCKET).upload(path, body, { contentType: "image/webp", cacheControl: "31536000" })
  if (error) throw new Error(`Upload failed: ${error.message}`)
  return db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** Storage path from a public URL of our bucket, or null for anything else. */
const pathOf = (url: string | null | undefined) => url?.split(`/object/public/${BUCKET}/`)[1] ?? null

async function removeFiles(db: NonNullable<ReturnType<typeof getSupabaseAdmin>>, urls: (string | null | undefined)[]) {
  const paths = urls.map(pathOf).filter((p): p is string => !!p)
  if (paths.length) await db.storage.from(BUCKET).remove(paths)
}

export type SaveResult = { ok: true } | { ok: false; error: string }

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const fileOf = (f: FormData, k: string) => {
  const v = f.get(k)
  return v instanceof File && v.size > 0 ? v : null
}

/** Create (no `originalId`) or update a university, uploading any new logo/letter as WebP. */
export async function saveUniversity(_: SaveResult | null, form: FormData): Promise<SaveResult> {
  try {
    const db = await admin()
    const originalId = text(form, "originalId")
    const id = originalId || text(form, "id").toLowerCase()
    const name = text(form, "name")
    const short = text(form, "short")
    if (!/^[a-z0-9-]+$/.test(id)) return { ok: false, error: "Code may only use small letters, numbers and dashes." }
    if (!name || !short) return { ok: false, error: "Full name and short name are required." }

    const { data: existing } = await db.from("universities").select("logo_url, letter_url").eq("id", id).maybeSingle()
    if (!originalId && existing) return { ok: false, error: `The code "${id}" is already used.` }

    const logo = fileOf(form, "logo")
    const letter = fileOf(form, "letter")
    if (!originalId && !logo) return { ok: false, error: "Please upload a logo." }

    const row: Record<string, unknown> = {
      name,
      short,
      place: text(form, "place"),
      logo_dark: form.get("logo_dark") === "on",
      is_visible: form.get("is_visible") === "on",
    }
    if (logo) row.logo_url = await upload(db, logo, "logo", id)
    if (letter) row.letter_url = await upload(db, letter, "letter", id)
    if (form.get("remove_letter") === "on" && !letter) row.letter_url = null

    if (originalId) {
      const { error } = await db.from("universities").update(row).eq("id", id)
      if (error) return { ok: false, error: error.message }
      // drop replaced files only after the row points at the new ones
      await removeFiles(db, [logo ? existing?.logo_url : null, row.letter_url !== undefined ? existing?.letter_url : null])
    } else {
      const { data: last } = await db.from("universities").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle()
      const { error } = await db.from("universities").insert({ id, ...row, sort_order: (last?.sort_order ?? 0) + 1 })
      if (error) return { ok: false, error: error.message }
    }
    refresh()
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Something went wrong." }
  }
}

export async function setVisible(id: string, visible: boolean) {
  const db = await admin()
  await db.from("universities").update({ is_visible: visible }).eq("id", id)
  refresh()
}

/** Swap places with the neighbour above (-1) or below (+1). */
export async function move(id: string, dir: -1 | 1) {
  const db = await admin()
  const { data } = await db.from("universities").select("id, sort_order").order("sort_order")
  if (!data) return
  const i = data.findIndex((r) => r.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= data.length) return
  await db.from("universities").update({ sort_order: data[j].sort_order }).eq("id", data[i].id)
  await db.from("universities").update({ sort_order: data[i].sort_order }).eq("id", data[j].id)
  refresh()
}

export async function deleteUniversity(id: string) {
  const db = await admin()
  const { data } = await db.from("universities").select("logo_url, letter_url").eq("id", id).maybeSingle()
  await db.from("universities").delete().eq("id", id)
  await removeFiles(db, [data?.logo_url, data?.letter_url])
  refresh()
}
