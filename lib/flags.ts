import "server-only"
import { getSupabaseAdmin } from "@/lib/supabase/server"

/** Switches the admin turns on and off in /admin/settings. Missing row or no DB = on, unless defaultOff. */
export const FLAGS = {
  demo_class: { label: "Book a free demo class", help: "Shows the demo button on course pages and the demo option in the enquiry form" },
  ask_fee: { label: "Ask for fees", help: "Shows the 'Ask for fees' button on course pages" },
  internship: { label: "Internship", help: "Highlights internships in the top bar, home page and course pages" },
  job_help: { label: "Job referrals", help: "Highlights job referrals in the top bar, home page and course pages" },
  whatsapp_bot: { label: "WhatsApp auto-reply bot", help: "Your WhatsApp on the phone works normally either way. Off: the website only reads messages (for student verification) and never replies. On: the website also sends an automatic bot reply to everyone who messages 86382 70013", defaultOff: true },
} as const

export type FlagKey = keyof typeof FLAGS

export async function getFlags(): Promise<Record<FlagKey, boolean>> {
  const out = Object.fromEntries(Object.entries(FLAGS).map(([k, v]) => [k, !("defaultOff" in v)])) as Record<FlagKey, boolean>
  const { data } = (await getSupabaseAdmin()?.from("site_flags").select("key, enabled")) ?? {}
  for (const r of data ?? []) if (r.key in out) out[r.key as FlagKey] = r.enabled
  return out
}
