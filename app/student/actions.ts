"use server"

import { deleteOwnAccount } from "@/lib/cleanup"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { publicName } from "@/lib/hire"
import { cleanName } from "@/lib/clean-name"
import {
  checkPin,
  currentStudent,
  endSession,
  hashPin,
  newVerifyCode,
  normPhone,
  readPinLink,
  saveStudentPhoto,
  startSession,
  studentId,
  spendPinLink,
  canReview,
} from "@/lib/student"

export type Msg = { error?: string; ok?: string; code?: string } | null

const LOCK_TRIES = 5
const LOCK_MINUTES = 15
const field = (fd: FormData, k: string, max = 120) => String(fd.get(k) ?? "").trim().slice(0, max)

export async function login(_: Msg, fd: FormData): Promise<Msg> {
  const phone = normPhone(field(fd, "phone", 20))
  const pin = field(fd, "pin", 4)
  const db = getSupabaseAdmin()
  if (!phone || !/^\d{4}$/.test(pin) || !db) return { error: "Enter your 10-digit phone number and 4-digit PIN." }

  const { data: s } = await db.from("students").select("id, pin_hash, failed_tries, locked_until, status").eq("phone", phone).maybeSingle()
  if (s?.locked_until && new Date(s.locked_until) > new Date()) {
    return { error: `Too many wrong tries. Try again after ${LOCK_MINUTES} minutes, or reset your PIN.` }
  }
  if (s) {
    // Count this try before checking the PIN. Only one of many requests sent at the same moment wins this
    // update, so a burst of parallel guesses can't slip past the lock.
    const tries = s.failed_tries + 1
    const { data: claimed } = await db
      .from("students")
      .update(tries >= LOCK_TRIES ? { failed_tries: tries, locked_until: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() } : { failed_tries: tries })
      .eq("id", s.id)
      .eq("failed_tries", s.failed_tries)
      .select("id")
    if (!claimed?.length) return { error: "Please try again." }
  }
  if (!s || s.status === "blocked" || !checkPin(pin, s.pin_hash)) {
    return { error: s && s.failed_tries + 1 >= LOCK_TRIES ? `Too many wrong tries. Try again after ${LOCK_MINUTES} minutes, or reset your PIN.` : "Phone number or PIN is wrong." }
  }
  await db.from("students").update({ failed_tries: 0, locked_until: null }).eq("id", s.id)
  await startSession(s.id)
  if (fd.get("stay")) return { ok: "Logged in" } // opened from the top bar: stay on this page
  redirect("/student")
}

/** First time: give a code to send as "Verify CDG 1234" from their own WhatsApp. */
export async function firstTime(_: Msg, fd: FormData): Promise<Msg> {
  const phone = normPhone(field(fd, "phone", 20))
  const db = getSupabaseAdmin()
  if (!phone || !db) return { error: "Enter a 10-digit mobile number, for example 99999 00000." }
  const dayAgo = new Date(Date.now() - 86400_000).toISOString()
  const { count } = await db.from("student_verify").select("code", { count: "exact", head: true }).eq("phone", phone).gte("created_at", dayAgo)
  if ((count ?? 0) >= 5) return { error: "Too many codes for this number today. Please try tomorrow, or call +91 86382 70013." }
  const code = await newVerifyCode(phone)
  return code ? { code } : { error: "Something went wrong. Please try again." }
}

export async function setPin(token: string, _: Msg, fd: FormData): Promise<Msg> {
  const pin = field(fd, "pin", 4)
  const again = field(fd, "pin2", 4)
  if (!/^\d{4}$/.test(pin)) return { error: "The PIN must be 4 digits." }
  if (pin !== again) return { error: "The two PINs don't match." }
  if (/^(\d)\1{3}$/.test(pin) || ["1234", "4321", "0123", "9876"].includes(pin)) return { error: "That PIN is too easy to guess. Pick another." }

  const id = await readPinLink(token)
  if (!id) return { error: "This link has expired or was already used. Send 'Reset my PIN' on WhatsApp for a new one." }
  await getSupabaseAdmin()!.from("students").update({ pin_hash: hashPin(pin), failed_tries: 0, locked_until: null }).eq("id", id)
  await spendPinLink(token)
  await startSession(id)
  redirect("/student")
}

export async function saveDetails(_: Msg, fd: FormData): Promise<Msg> {
  const me = await currentStudent()
  if (!me) redirect("/student")
  const name = cleanName(field(fd, "name", 80))
  const email = field(fd, "email", 120)
  if (!name) return { error: "Please enter your real name, letters only." }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: "That email address doesn't look right." }
  await getSupabaseAdmin()!
    .from("students")
    .update({
      name,
      email: email || null,
      // a blank box keeps what was saved before, so nothing is wiped by accident
      course: field(fd, "course") || me.course,
      qualification: field(fd, "qualification") || me.qualification,
      skills: cleanSkills(field(fd, "skills", 300)).join(", ") || me.skills,
      updated_at: new Date().toISOString(),
    })
    .eq("id", me.id)
  revalidatePath("/student")
  return { ok: "Saved." }
}

const STEPS = {
  internship_join: { from: ["none"], set: { internship: "requested" }, type: "internship", note: "asked to join an internship" },
  internship_done: { from: ["doing"], set: { internship: "done_requested" }, type: "internship", note: "says the internship is completed, please confirm" },
  job: { from: ["none", "no"], set: { job: "requested" }, type: "job", note: "asked to join job referrals" },
} as const

/** Student asks; admin decides. Also drops a Pending lead so it shows up in Leads straight away. */
export async function ask(step: keyof typeof STEPS) {
  const me = await currentStudent()
  if (!me) redirect("/student")
  const s = STEPS[step]
  const now = step === "job" ? me.job : me.internship
  if (!(s.from as readonly string[]).includes(now)) return
  const db = getSupabaseAdmin()!
  await db.from("students").update({ ...s.set, updated_at: new Date().toISOString() }).eq("id", me.id)
  await db.from("enquiries").insert({
    phone: me.phone,
    channel: "Website",
    status: "New",
    request_type: s.type,
    source_page: "/student",
    sources: ["Student login"],
    name: me.name,
    course: me.course,
    qualification: me.qualification,
    email: me.email,
    escalation_note: `Student ${studentId(me.code)} ${s.note}`,
  })
  revalidatePath("/student")
}

/** Student takes themselves off job referrals (or cancels the request). Admin can still set it again. */
export async function leaveJob() {
  const me = await currentStudent()
  if (!me || !["requested", "yes"].includes(me.job)) return
  const db = getSupabaseAdmin()!
  await db.from("students").update({ job: "none", updated_at: new Date().toISOString() }).eq("id", me.id)
  // close the job lead the request made, so admin no longer sees it as open (kept as Lost for the record)
  await db
    .from("enquiries")
    .update({ status: "Lost" })
    .eq("phone", me.phone)
    .eq("request_type", "job")
    .not("status", "in", "(Lost,Enrolled,Completed)")
  revalidatePath("/student")
  revalidatePath("/hire")
  revalidatePath("/admin/leads")
  revalidatePath("/admin/students")
}

/** "Delete my account": only the logged-in student's own data, only when nothing is pending. */
export async function deleteMyAccount(): Promise<{ error: string } | void> {
  const me = await currentStudent()
  if (!me) return { error: "Please log in again." }
  let res: true | string
  try {
    res = await deleteOwnAccount(me.phone)
  } catch {
    return { error: "Something went wrong. Nothing more was deleted. Please call +91 86382 70013." }
  }
  if (res !== true) {
    return { error: "You have a course in progress, a fee pending or an internship open, so your account can't be deleted yet. Please contact the centre on +91 86382 70013." }
  }
  await endSession()
  redirect("/student?deleted=1")
}

export async function logout() {
  await endSession()
  redirect("/")
}

export async function uploadPhoto(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const me = await currentStudent()
  if (!me) return { error: "Please log in again" }
  const file = form.get("photo")
  if (!(file instanceof File) || !["image/webp", "image/png", "image/jpeg"].includes(file.type) || file.size === 0 || file.size > 1024 * 1024)
    return { error: "Pick a photo (JPG or PNG)" }
  const error = await saveStudentPhoto(me.id, file)
  if (error) return { error }
  revalidatePath("/student")
  return { ok: true }
}

/** Removes one skill tag from the student's list. */
export async function removeSkill(skill: string) {
  const me = await currentStudent()
  if (!me) return
  const left = (me.skills ?? "").split(/[,\n]/).map((s) => s.trim()).filter((s) => s && s !== skill)
  await getSupabaseAdmin()!.from("students").update({ skills: left.join(", ") || null, updated_at: new Date().toISOString() }).eq("id", me.id)
  revalidatePath("/student")
}

/** Adds one skill tag (ignored if already there). */
/** One skill: letters, digits, space and + . # - & / ( ) only; single spaces; must contain a letter; known names get their proper casing. */
const KNOWN_SKILLS = ["AutoCAD", "Revit", "SketchUp", "3ds Max", "SolidWorks", "CATIA", "Fusion 360", "STAAD Pro", "ETABS", "Photoshop"]
function cleanSkill(raw: string): string | null {
  const s = raw.replace(/[^\p{L}\p{N} +.#&/()-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40)
  if (!/\p{L}/u.test(s)) return null
  return KNOWN_SKILLS.find((k) => k.toLowerCase() === s.toLowerCase()) ?? s
}
/** Comma/newline list -> cleaned, de-duplicated (case-insensitive), max 20. */
function cleanSkills(raw: string): string[] {
  const out: string[] = []
  for (const part of raw.split(/[,\n]/)) {
    const s = cleanSkill(part)
    if (s && !out.some((x) => x.toLowerCase() === s.toLowerCase()) && out.length < 20) out.push(s)
  }
  return out
}

export async function addSkill(skill: string) {
  const me = await currentStudent()
  const s = cleanSkill(skill.replace(/[,\n]/g, " "))
  if (!me || !s) return
  const list = cleanSkills(me.skills ?? "")
  if (list.some((x) => x.toLowerCase() === s.toLowerCase()) || list.length >= 20) return
  await getSupabaseAdmin()!.from("students").update({ skills: [...list, s].join(", ").slice(0, 300), updated_at: new Date().toISOString() }).eq("id", me.id)
  revalidatePath("/student")
}

/** Student cancels one requested course. Enrolled leads are never touched. A lead left with no courses is marked Lost, so admin keeps the record. */
export async function cancelCourse(courseId: string) {
  const me = await currentStudent()
  if (!me) return
  const db = getSupabaseAdmin()!
  const { data } = await db.from("enquiries").select("id, courses, escalation_note").eq("phone", me.phone).not("status", "in", "(Enrolled,Completed)")
  for (const e of data ?? []) {
    const list = (e.courses ?? []) as { id: string; name: string }[]
    if (!list.some((c) => c.id === courseId)) continue
    const left = list.filter((c) => c.id !== courseId)
    const note = [e.escalation_note, `Student cancelled: ${list.find((c) => c.id === courseId)!.name}`].filter(Boolean).join(" · ")
    await db
      .from("enquiries")
      .update(left.length ? { courses: left, course: left[0].name, course_id: left[0].id, escalation_note: note } : { status: "Lost", escalation_note: note })
      .eq("id", e.id)
  }
  revalidatePath("/student")
}

/** One review per student, sent once and not editable. It shows on the website only after the admin approves it. */
export async function saveReview(_prev: Msg, fd: FormData): Promise<Msg> {
  const me = await currentStudent()
  if (!me) return { error: "Please log in again." }
  if (!(await canReview(me.phone))) return { error: "You can write a review once you have joined a course with us." }
  const rating = Number(fd.get("rating"))
  const body = field(fd, "body", 400).replace(/\s+/g, " ")
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Choose a star rating." }
  if (body.length < 20) return { error: "Please write at least a couple of sentences (20 letters)." }
  const db = getSupabaseAdmin()
  if (!db) return { error: "Could not save. Please try again." }
  const { error } = await db.from("reviews").insert({ student_id: me.id, name: publicName(me.name), course: me.course, rating, body, status: "pending" })
  if (error) return { error: error.code === "23505" ? "You have already sent a review." : "Could not save. Please try again." }
  revalidatePath("/student")
  revalidatePath("/admin", "layout")
  return { ok: "Thank you! We will check it and put it on the website." }
}
