import "server-only"
import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { cleanName } from "@/lib/clean-name"
import { SITE_URL } from "@/lib/site"

export const SESSION_COOKIE = "cd_student"
const SESSION_DAYS = 30
const LINK_MINUTES = 30
const VERIFY_HOURS = 24

export type Student = {
  id: string
  code: number
  phone: string
  name: string
  email: string | null
  course: string | null
  qualification: string | null
  skills: string | null
  is_external: boolean
  status: "pending" | "active" | "blocked"
  internship: "none" | "requested" | "doing" | "done_requested" | "done"
  job: "none" | "requested" | "yes" | "no"
  created_at: string
}

export const STUDENT_FIELDS = "id, code, phone, name, email, course, qualification, skills, is_external, status, internship, job, created_at"

export const studentId = (code: number) => `CDG-${String(code).padStart(4, "0")}`
const sha = (s: string) => createHash("sha256").update(s).digest("hex")

/** "91" + 10 digits, the same shape WhatsApp and the enquiry form use. */
export function normPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "")
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2)
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d) ? `91${d}` : null
}

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex")
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`
}

export function checkPin(pin: string, stored: string | null) {
  if (!stored) return false
  const [salt, hash] = stored.split(":")
  const a = Buffer.from(hash, "hex")
  const b = scryptSync(pin, salt, 32)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** One-time set-PIN link, 30 minutes. Older unused links for the student stop working. */
export async function newPinLink(studentIdValue: string) {
  const db = getSupabaseAdmin()!
  await db.from("student_links").update({ used_at: new Date().toISOString() }).eq("student_id", studentIdValue).is("used_at", null)
  const token = randomBytes(24).toString("base64url")
  await db.from("student_links").insert({
    token_hash: sha(token),
    student_id: studentIdValue,
    expires_at: new Date(Date.now() + LINK_MINUTES * 60_000).toISOString(),
  })
  return `${SITE_URL}/student/pin/${token}`
}

/** Valid, unused link -> student id. Does not use it up. */
export async function readPinLink(token: string) {
  const { data } = await getSupabaseAdmin()!
    .from("student_links")
    .select("student_id, expires_at, used_at")
    .eq("token_hash", sha(token))
    .maybeSingle()
  if (!data || data.used_at || new Date(data.expires_at) < new Date()) return null
  return data.student_id as string
}

export async function spendPinLink(token: string) {
  await getSupabaseAdmin()!.from("student_links").update({ used_at: new Date().toISOString() }).eq("token_hash", sha(token))
}

/** 6-digit code the student sends as "Verify CDG 123456" from their own WhatsApp (pre-filled by the button). 6 digits so a flood of sign-ups cannot use up every code. */
export async function newVerifyCode(phone: string, enquiryId: string | null = null) {
  const db = getSupabaseAdmin()!
  const now = new Date().toISOString()
  for (let i = 0; i < 6; i++) {
    const code = String(randomInt(100000, 1000000))
    await db.from("student_verify").delete().eq("code", code).or(`used_at.not.is.null,expires_at.lt.${now}`)
    const { error } = await db.from("student_verify").insert({
      code,
      phone,
      enquiry_id: enquiryId,
      expires_at: new Date(Date.now() + VERIFY_HOURS * 3600_000).toISOString(),
    })
    if (!error) return code
  }
  return null
}

export function verifyWhatsAppHref(code: string) {
  const to = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918638270013"
  return `https://wa.me/${to}?text=${encodeURIComponent(`Verify CDG ${code}`)}`
}

export async function startSession(id: string) {
  const token = randomBytes(32).toString("base64url")
  await getSupabaseAdmin()!.from("student_sessions").insert({
    token_hash: sha(token),
    student_id: id,
    expires_at: new Date(Date.now() + SESSION_DAYS * 86400_000).toISOString(),
  })
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  })
}

export async function endSession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) await getSupabaseAdmin()?.from("student_sessions").delete().eq("token_hash", sha(token))
  jar.delete(SESSION_COOKIE)
}

export async function currentStudent(): Promise<Student | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const db = getSupabaseAdmin()
  if (!token || !db) return null
  const { data: s } = await db.from("student_sessions").select("student_id, expires_at").eq("token_hash", sha(token)).maybeSingle()
  if (!s || new Date(s.expires_at) < new Date()) return null
  const { data } = await db.from("students").select(STUDENT_FIELDS).eq("id", s.student_id).maybeSingle()
  return data && data.status !== "blocked" ? (data as Student) : null
}

/**
 * WhatsApp messages the website answers even with the bot off:
 * "Verify CDG 1234" (creates the login, sends a set-PIN link) and "Reset my PIN".
 * Replies are free: the student messaged first. Returns the reply text, or null to stay silent.
 */
export async function studentWhatsAppReply(from: string, text: string, waName: string | null): Promise<string | null> {
  const db = getSupabaseAdmin()
  if (!db) return null
  const phone = normPhone(from)
  if (!phone) return null

  const verify = text.match(/verify\s*cdg\s*(\d{4}(?:\d{2})?)\b/i)
  if (verify) {
    const { data: v } = await db.from("student_verify").select("code, phone, enquiry_id, expires_at, used_at").eq("code", verify[1]).maybeSingle()
    if (!v || v.used_at || new Date(v.expires_at) < new Date() || v.phone !== phone) {
      return "That code didn't match this number or has expired. Open caddesk.neeed.in/student and tap 'New here' to get a new one."
    }
    await db.from("student_verify").update({ used_at: new Date().toISOString() }).eq("code", v.code)

    let { data: student } = await db.from("students").select("id, status").eq("phone", phone).maybeSingle()
    if (!student) {
      const { data: lead } = await db
        .from("enquiries")
        .select("id, name, email, course, qualification")
        .eq("phone", phone)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      const { data: made } = await db
        .from("students")
        .insert({
          phone,
          name: cleanName(lead?.name) || cleanName(waName) || "Student",
          email: lead?.email ?? null,
          course: lead?.course ?? null,
          qualification: lead?.qualification ?? null,
          enquiry_id: v.enquiry_id ?? lead?.id ?? null,
        })
        .select("id, status")
        .single()
      student = made
    }
    if (!student || student.status === "blocked") return null
    const link = await newPinLink(student.id)
    return `Your number is verified. Tap this link to set your 4-digit PIN (works once, for 30 minutes):\n${link}`
  }

  if (/^\s*(reset\s*(my)?\s*pin|forgot\s*(my)?\s*pin)\s*$/i.test(text)) {
    const { data: student } = await db.from("students").select("id, status").eq("phone", phone).maybeSingle()
    if (!student || student.status === "blocked") {
      return "There is no student login for this number yet. Open caddesk.neeed.in/student and tap 'New here'."
    }
    const dayAgo = new Date(Date.now() - 86400_000).toISOString()
    const { count } = await db.from("student_links").select("token_hash", { count: "exact", head: true }).eq("student_id", student.id).gte("created_at", dayAgo)
    if ((count ?? 0) >= 3) return "You have asked for 3 PIN links today. Please try again tomorrow, or call us on +91 86382 70013."
    const link = await newPinLink(student.id)
    return `Tap this link to set a new 4-digit PIN (works once, for 30 minutes):\n${link}`
  }

  return null
}

const PHOTO_BUCKET = "student-photos"

/** Public URL of the student's photo, or null if none uploaded. Path is `<id>.webp` (older uploads: `<id>.jpg`). */
export async function studentPhoto(id: string): Promise<string | null> {
  const db = getSupabaseAdmin()
  if (!db) return null
  const { data } = await db.storage.from(PHOTO_BUCKET).list("", { search: id, limit: 2 })
  const f = data?.find((x) => x.name === `${id}.webp`) ?? data?.find((x) => x.name === `${id}.jpg`)
  if (!f) return null
  const v = new Date(f.updated_at ?? Date.now()).getTime()
  return `${db.storage.from(PHOTO_BUCKET).getPublicUrl(f.name).data.publicUrl}?v=${v}`
}

export async function saveStudentPhoto(id: string, file: File): Promise<string | null> {
  const db = getSupabaseAdmin()
  if (!db) return "Photo upload is not available right now"
  // bucket is created on first use; "already exists" is fine
  const opts = { public: true, fileSizeLimit: 1024 * 1024, allowedMimeTypes: ["image/webp"] }
  const made = await db.storage.createBucket(PHOTO_BUCKET, opts)
  if (made.error) await db.storage.updateBucket(PHOTO_BUCKET, opts) // older buckets only allowed JPEG
  let body: Buffer = Buffer.from(await file.arrayBuffer())
  // already WebP from the browser: store as is (no second compression). Otherwise convert once at high quality.
  if (file.type !== "image/webp") {
    // loaded only here: a top-level import crashed every page that uses this file when sharp failed to load
    const sharp = (await import("sharp").catch(() => null))?.default
    if (!sharp) return "Please upload a WebP, or try another browser"
    body = await sharp(body).rotate().webp({ quality: 92, smartSubsample: true, effort: 6 }).toBuffer()
  }
  const { error } = await db.storage.from(PHOTO_BUCKET).upload(`${id}.webp`, body, { contentType: "image/webp", upsert: true })
  if (error) return "Could not save the photo. Try again."
  await db.storage.from(PHOTO_BUCKET).remove([`${id}.jpg`]) // old JPEG, if any
  return null
}

// learning first, then finished, then still requested; the strongest status wins when a course is in two leads
const RANK = { Enrolled: 0, Completed: 1, Requested: 2 } as const

export type MyCourse = { id: string; name: string; status: "Requested" | "Enrolled" | "Completed"; date: string }

/** WhatsApp sign-up funnel for admin: asked for a code -> verified (account made) -> set a PIN. */
export async function signupCounts() {
  const db = getSupabaseAdmin()
  if (!db) return { started: 0, accounts: 0, pinSet: 0 }
  // ponytail: reads up to 1000 rows of each (Supabase cap); move to a SQL count(distinct) if sign-ups pass that
  const [codes, students] = await Promise.all([db.from("student_verify").select("phone"), db.from("students").select("phone, pin_hash")])
  const made = students.data ?? []
  return {
    started: new Set([...(codes.data ?? []), ...made].map((r) => r.phone)).size,
    accounts: made.length,
    pinSet: made.filter((s) => s.pin_hash).length,
  }
}

/** Courses from this phone's website enquiries. A lead marked Enrolled in admin shows as Enrolled; Lost / Wrong number are hidden. */
/** Only students with a course marked Learning or Completed may write a review. */
export async function canReview(phone: string): Promise<boolean> {
  const { count } = (await getSupabaseAdmin()?.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", phone).in("status", ["Enrolled", "Completed"])) ?? {}
  return (count ?? 0) > 0
}

export async function myCourses(phone: string): Promise<MyCourse[]> {
  const db = getSupabaseAdmin()
  if (!db) return []
  const { data } = await db
    .from("enquiries")
    .select("courses, status, created_at")
    .eq("phone", phone)
    .not("status", "in", "(Lost,\"Wrong Number\")")
    .order("created_at", { ascending: false })
    .limit(50)
  const out = new Map<string, MyCourse>()
  for (const e of data ?? []) {
    const status = e.status === "Completed" ? "Completed" : e.status === "Enrolled" ? "Enrolled" : "Requested"
    for (const c of (e.courses ?? []) as { id: string; name: string }[]) {
      const had = out.get(c.id)
      if (!had || RANK[status] < RANK[had.status]) out.set(c.id, { id: c.id, name: c.name, status, date: e.created_at })
    }
  }
  return [...out.values()].sort((a, b) => RANK[a.status] - RANK[b.status])
}
