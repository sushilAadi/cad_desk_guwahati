import "server-only"
import { getSupabaseAdmin } from "@/lib/supabase/server"

/** Switches the admin turns on and off in /admin/settings. Missing row or no DB = on, unless defaultOff. */
export const FLAGS = {
  demo_class: { label: "Book a free demo class", help: "Shows the demo button on course pages and the demo option in the enquiry form" },
  ask_fee: { label: "Ask for fees", help: "Shows the 'Ask for fees' button on course pages" },
  internship: { label: "Internship", help: "Highlights internships in the top bar, home page and course pages" },
  job_help: { label: "Job referrals", help: "Highlights job referrals in the top bar, home page and course pages" },
  whatsapp_bot: { label: "WhatsApp auto-reply bot", help: "Your WhatsApp on the phone works normally either way. Off: the website only reads messages (for student verification) and never replies. On: the website also sends an automatic bot reply to everyone who messages 86382 70013", defaultOff: true },
  auto_cleanup: { label: "Automatic data cleanup", help: "Every morning, deletes the people listed under 'Automatic cleanup' below once their date has passed (rules are in the Privacy Policy). Off: nothing is deleted, the list only shows who would be", defaultOff: true },
} as const

export type FlagKey = keyof typeof FLAGS

export async function getFlags(): Promise<Record<FlagKey, boolean>> {
  const out = Object.fromEntries(Object.entries(FLAGS).map(([k, v]) => [k, !("defaultOff" in v)])) as Record<FlagKey, boolean>
  const { data } = (await getSupabaseAdmin()?.from("site_flags").select("key, enabled")) ?? {}
  for (const r of data ?? []) if (r.key in out) out[r.key as FlagKey] = r.enabled
  return out
}

/** Number settings in /admin/settings. Missing row or no DB = the default. */
export const NUMBERS = {
  class_reminder_gap_days: { label: "Days between missed-class reminders", help: "After a missed-class reminder, the button for that student stays grey for this many days", min: 1, max: 30, default: 3, unit: "days" },
  referral_percent: { label: "Referral reward (% of course fee)", help: "A student shares their ID (CDG-0042) as a code. The friend gets this % off their fee, and the student gets the same % of that fee when the friend joins. The Leads page works out both amounts; you give them at the centre. 0 turns the offer off (hides the Invite a friend card and the code box)", min: 0, max: 20, default: 0, unit: "%" },
} as const

export type NumberKey = keyof typeof NUMBERS

export async function getNumber(key: NumberKey): Promise<number> {
  const { data } = (await getSupabaseAdmin()?.from("site_settings").select("value").eq("key", key).maybeSingle()) ?? {}
  return data?.value ?? NUMBERS[key].default
}
