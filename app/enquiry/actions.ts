"use server"

import { cleanName } from "@/lib/clean-name"
import { createHash } from "node:crypto"
import { headers } from "next/headers"
import { getFlags, getReferral } from "@/lib/flags"
import { getPublicCourses } from "@/lib/public-courses"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { SITE_CONTACT_PHONE_DISPLAY } from "@/lib/site"
import { newVerifyCode } from "@/lib/student"
import { DEMO_SLOTS, demoDayOk, demoFollowUp, shortDay } from "@/lib/followup"
import { JOINED_STATUSES, parseReferralCode } from "@/lib/referral"
import { alertNewLead, indianMobile } from "@/lib/lead-alert"
import { seenPhoneHash } from "@/lib/referral-seen"

export type EnquiryValues = {
  type: string
  name: string
  phone: string
  email: string
  qualification: string
  batch: string
  mode: string
  message: string
  courses: string[]
  heard: string[]
  demo_on: string
  demo_slot: string
  ref: string
}

export type EnquiryState =
  | { ok: true; name: string; phone: string; type: string; verify?: string | null; demo?: string | null }
  | { ok: false; errors: Record<string, string>; values: EnquiryValues; message?: string }
  | null

const BATCHES = ["Morning", "Afternoon", "Evening", "Weekend", "Flexible"]
const MODES = ["Classroom", "Online", "Either"]
// matches the values already used in enquiries.sources, plus a few more
const HEARD = ["News Paper", "TV/Banners", "Presentations", "Social media", "Friend or relative", "Google search", "Other"]

// ponytail: per-instance memory, so it resets on a cold start and is not shared across servers. A first line of
// defence against a flood from one address; move to Upstash/Redis if the form is ever hammered.
const hits = new Map<string, { n: number; since: number }>()
const WINDOW_MS = 15 * 60 * 1000
const MAX_PER_WINDOW = 20 // shared college / hostel Wi-Fi sends many students from one address

function tooMany(ip: string) {
  const now = Date.now()
  const h = hits.get(ip)
  if (!h || now - h.since > WINDOW_MS) {
    hits.set(ip, { n: 1, since: now })
    return false
  }
  h.n += 1
  return h.n > MAX_PER_WINDOW
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const text = (k: string, max = 200) => String(formData.get(k) ?? "").trim().slice(0, max)
  const values: EnquiryValues = {
    type: ["register", "demo", "internship", "job"].includes(text("type", 20)) ? text("type", 20) : "enquiry",
    name: text("name", 80),
    phone: text("phone", 30),
    email: text("email", 120),
    qualification: text("qualification", 120),
    batch: BATCHES.includes(text("batch", 20)) ? text("batch", 20) : "",
    mode: MODES.includes(text("mode", 20)) ? text("mode", 20) : "",
    message: text("message", 500),
    courses: formData.getAll("course").map(String).slice(0, 10),
    heard: formData.getAll("heard").map(String).filter((h) => HEARD.includes(h)),
    demo_on: text("demo_on", 10),
    demo_slot: DEMO_SLOTS.includes(text("demo_slot", 20)) ? text("demo_slot", 20) : "",
    ref: text("ref", 20),
  }

  // Bots: a hidden field real people never fill, and a form that was "filled" faster than a person can.
  const startedAt = Number(formData.get("t"))
  if (text("website", 50) || !startedAt || Date.now() - startedAt < 2500) {
    return { ok: true, name: values.name || "there", phone: values.phone, type: values.type } // pretend success, store nothing
  }

  const errors: Record<string, string> = {}
  const realName = cleanName(values.name)
  if (!realName) errors.name = "Please enter the student's name, letters only."
  else values.name = realName
  const mobile = indianMobile(values.phone)
  if (!mobile) errors.phone = "Enter a 10-digit mobile number, for example 99999 00000."
  if (values.email && !EMAIL.test(values.email)) errors.email = "That email address doesn't look right."
  if (!values.courses.length) errors.course = "Choose at least one course."
  const refCode = values.ref ? parseReferralCode(values.ref) : null
  if (values.ref && !refCode) errors.ref = "That code doesn't look right. It looks like CDG-0042. Or leave it empty."
  if (formData.get("consent") !== "on") errors.consent = "Please tick the box so we can contact you."
  if (Object.keys(errors).length || !mobile) return { ok: false, errors, values }

  const flags = await getFlags()
  if ((values.type === "demo" && !flags.demo_class) || (values.type === "internship" && !flags.internship) || (values.type === "job" && !flags.job_help)) values.type = "enquiry"
  const isDemo = values.type === "demo"
  if (isDemo) {
    if (!demoDayOk(values.demo_on)) errors.demo_on = "Pick a day from tomorrow up to two weeks ahead. We are closed on Sundays."
    if (!values.demo_slot) errors.demo_slot = "Pick a time for your demo class."
    if (Object.keys(errors).length) return { ok: false, errors, values }
  }
  const demo = isDemo ? `${shortDay(values.demo_on)}, ${values.demo_slot}` : null

  const ip = ((await headers()).get("x-forwarded-for") ?? "unknown").split(",")[0].trim()
  const ipHash = createHash("sha256").update(`cad-desk:${ip}`).digest("hex").slice(0, 32)
  if (tooMany(ip)) {
    return { ok: false, errors: {}, values, message: `Too many submissions from this connection. Please call us on ${SITE_CONTACT_PHONE_DISPLAY}.` }
  }

  // Only courses that really exist: ids from the form are checked against the catalogue.
  const catalogue = await getPublicCourses()
  const chosen = values.courses.map((id) => catalogue.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => !!c)
  if (!chosen.length) return { ok: false, errors: { course: "Choose at least one course." }, values }

  const supabase = getSupabaseAdmin()
  const failed: EnquiryState = {
    ok: false,
    errors: {},
    values,
    message: `We couldn't save that just now. Please try again, or call us on ${SITE_CONTACT_PHONE_DISPLAY}.`,
  }
  if (!supabase) return failed

  const phone = `91${mobile}` // same format the WhatsApp bot stores, so one person is one phone number everywhere

  // Only offer "Create your student login" when this number has no student account yet.
  const { data: hasLogin } = await supabase.from("students").select("id").eq("phone", phone).maybeSingle()
  const verify = (enquiryId: string | null = null) => (hasLogin ? Promise.resolve(null) : newVerifyCode(phone, enquiryId))

  // The same number twice in ten minutes is a double click or a retry, not a second enquiry.
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const { data: recent } = await supabase.from("enquiries").select("id").eq("phone", phone).eq("channel", "Website").eq("request_type", values.type).not("sources", "cs", '{"Student login"}').gte("created_at", since).limit(1)
  if (recent && recent.length) return { ok: true, name: values.name, phone: mobile, type: values.type, verify: await verify(), demo }

  // Bulk booking guard, shared by every server (the in-memory one above is per instance):
  // at most 20 forms an hour from one connection, and 3 a day for one phone number.
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const [byIp, byPhone] = await Promise.all([
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", hourAgo),
    supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", phone).eq("channel", "Website").not("sources", "cs", '{"Student login"}').gte("created_at", dayAgo),
  ])
  if ((byIp.count ?? 0) >= 20) {
    return { ok: false, errors: {}, values, message: `Too many requests from this connection. Please call us on ${SITE_CONTACT_PHONE_DISPLAY}.` }
  }
  if ((byPhone.count ?? 0) >= 3) return { ok: false, errors: {}, values, message: `We already have 3 requests from this number today. Our team will call you, or call us on ${SITE_CONTACT_PHONE_DISPLAY}.` }

  // Friend's referral code (only while the offer is on; the box is hidden otherwise). Every rule is checked here, not in the browser:
  // the referrer joined a course, is not blocked, is not this number; and this number is new (no enquiry or login before),
  // so a number can be referred only once.
  let referredBy: string | null = null
  if (refCode && (await getReferral()).on) {
    const refErr = (msg: string): EnquiryState => ({ ok: false, errors: { ref: msg }, values })
    // "new number" first, so a known number can't be used to find out which codes are real
    const [{ count: before }, { data: seen }] = await Promise.all([
      supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", phone),
      supabase.from("referral_seen_phones").select("phone_hash").eq("phone_hash", seenPhoneHash(phone)).maybeSingle(),
    ])
    if (hasLogin || before || seen) return refErr("Referral codes are only for new students, and we already have this number. Please leave the code empty.")
    const { data: friend } = await supabase.from("students").select("id, phone, status").eq("code", refCode).maybeSingle()
    const { count: friendJoined } = friend
      ? await supabase.from("enquiries").select("id", { count: "exact", head: true }).eq("phone", friend.phone).in("status", JOINED_STATUSES)
      : { count: 0 }
    if (!friend || friend.status === "blocked" || !friendJoined) return refErr("This referral code isn't active. Check it with your friend, or leave it empty.")
    if (friend.phone === phone) return refErr("You can't use your own code. Please leave it empty.") // unreachable (own number has a login), kept as a guard
    referredBy = friend.id
  }

  // enquiries has no columns for these, so they go in one readable note line for the counsellor.
  const note = [
    `Request: ${values.type === "register" ? "Registration" : values.type === "demo" ? "Free demo class" : values.type === "internship" ? "Internship" : values.type === "job" ? "Job referral" : "Enquiry"}`,
    demo && `Demo: ${demo}`,
    values.mode && `Mode: ${values.mode}`,
    values.message && `Message: ${values.message}`,
  ]
    .filter(Boolean)
    .join(" | ")

  const { data: saved, error } = await supabase.from("enquiries").insert({
    phone,
    channel: "Website",
    status: "New",
    request_type: values.type,
    ip_hash: ipHash,
    source_page: text("from", 120).startsWith("/") ? text("from", 120) : null,
    sources: ["Website Form", ...values.heard],
    name: values.name,
    course: chosen[0].title,
    course_id: chosen[0].id,
    courses: chosen.map((c) => ({ id: c.id, name: c.title })),
    qualification: values.qualification || null,
    batch_time: values.batch || null,
    email: values.email || null,
    escalation_note: note,
    referred_by: referredBy,
    ...(isDemo && { demo_on: values.demo_on, demo_slot: values.demo_slot, follow_up_on: demoFollowUp(values.demo_on) }), // call to confirm the day before
  }).select("id").single()

  if (error) {
    console.error("[enquiry-form] insert failed:", error.code, error.message) // no personal details in the log
    return failed
  }

  // an account made before this form, with no usable WhatsApp name, takes the name typed here
  await supabase.from("students").update({ name: values.name }).eq("phone", phone).eq("name", "Student")

  const kind = { register: "registration", demo: "free demo class booking", internship: "internship request", job: "job referral request" }[values.type as string] ?? "enquiry"
  const courseText = chosen.map((c) => c.title).join(", ") + (demo ? ` (demo ${demo})` : "")
  alertNewLead({ kind, name: values.name, phone, courses: courseText, source: "Website form" })

  // Lets them make a student login in one tap: send "Verify CDG 1234" on WhatsApp.
  return { ok: true, name: values.name, phone: mobile, type: values.type, verify: await verify(saved?.id ?? null), demo }
}
