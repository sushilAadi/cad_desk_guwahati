import "server-only"
import { getSupabaseAdmin } from "@/lib/supabase/server"

/** Switches the admin turns on and off in /admin/settings. Missing row or no DB = on, unless defaultOff. */
export const FLAGS = {
  demo_class: { label: "Book a free demo class", help: "Shows the demo button on course pages and the demo option in the enquiry form" },
  ask_fee: { label: "Ask for fees", help: "Shows the 'Ask for fees' button on course pages" },
  internship: { label: "Internship", help: "Highlights internships in the top bar, home page and course pages" },
  job_help: { label: "Job referrals", help: "Highlights job referrals in the top bar, home page and course pages" },
  whatsapp_bot: { label: "WhatsApp auto-reply bot", help: "Your WhatsApp on the phone works normally either way. Off: the website only reads messages (for student verification) and never replies. On: the website also sends an automatic bot reply to everyone who messages 86382 70013", defaultOff: true },
  referral: { label: "Referral offer", help: "On: students who joined a course can share their code, and new students can enter it. Off (paused): the code box and the Invite a friend card are hidden and no new codes are accepted. Rewards already earned can still be given on the Leads page", defaultOff: true, group: "referral" },
  lead_alert: { label: "New lead alert on WhatsApp", help: "On: every new lead (website form or WhatsApp bot) sends a WhatsApp message to the office number below, so staff can call fast (about Rs 0.12 per lead, paid to Meta). Off: no alert messages are sent, so nothing is charged. Leads are still saved either way" },
  dark_default: { label: "Website starts in dark mode", help: "On: visitors see the dark look the first time. Off: they see the light look. A visitor who taps the sun/moon button keeps their own choice", group: "look" },
  frame_default: { label: "Website starts with page borders", help: "On: the thin page border lines and striped strips show. Off: they are hidden. A visitor who taps the borders button keeps their own choice", group: "look" },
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
  office_alert_phone: { label: "Office number for new lead alerts", help: "10-digit mobile that gets a WhatsApp message for every new lead. Empty = no alerts", min: 0, max: 919999999999, default: 0, unit: "", phone: true },
  referral_percent: { label: "New student's discount", help: "% off the course fee for a new student who joins with a code. The Leads page works out the amount", min: 0, max: 50, default: 0, unit: "%", group: "referral" },
  referrer_reward_percent: { label: "Reward for the student who invited", help: "% of the friend's course fee (after discount). Given at the centre once the friend has paid at least half. Can be the same as the discount or different", min: 0, max: 50, default: 0, unit: "%", group: "referral" },
  referral_max_friends: { label: "Rewards per student", help: "A student gets rewards for at most this many friends. Friends after that still get their discount. 0 = no limit", min: 0, max: 100, default: 5, unit: "friends", group: "referral" },
} as const

export type NumberKey = keyof typeof NUMBERS

/** Referral offer: friend's discount and inviting student's reward (% of the friend's course fee), the limit, and the pause switch. */
export type Referral = { on: boolean; friend: number; reward: number; cap: number }
export async function getReferral(): Promise<Referral> {
  const [flags, friend, reward, cap] = await Promise.all([getFlags(), getNumber("referral_percent"), getNumber("referrer_reward_percent"), getNumber("referral_max_friends")])
  return { on: flags.referral && (friend > 0 || reward > 0), friend, reward, cap }
}

export async function getNumber(key: NumberKey): Promise<number> {
  const { data } = (await getSupabaseAdmin()?.from("site_settings").select("value").eq("key", key).maybeSingle()) ?? {}
  return data?.value ?? NUMBERS[key].default
}
