// Follow-up rules for leads. Pure, so scripts/check-followup.mjs can test them.
// same as istDatePlus in lib/reminders.ts; repeated so node can run the check without a bundler
const istDatePlus = (n: number, now = new Date()) => new Date(now.getTime() + n * 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })

/** Statuses where nobody needs to call again. */
export const CLOSED_STATUSES = ["Enrolled", "Completed", "Lost", "Wrong Number"] as const

/**
 * Next-call date after a status change. null = clear it, undefined = leave it as it is.
 * No answer: try again tomorrow. Call back: tomorrow unless a date is already set. Closed: no more calls.
 */
export function followUpAfterStatus(status: string, current: string | null, now = new Date()): string | null | undefined {
  if ((CLOSED_STATUSES as readonly string[]).includes(status)) return null
  if (status === "No Answer") return istDatePlus(1, now)
  // the admin then picks the real date; a month ahead meanwhile so the student is never forgotten
  if (status === "Join Later") return current && current > istDatePlus(1, now) ? current : istDatePlus(30, now)
  if (status === "Call Back") return current ?? istDatePlus(1, now)
  return undefined
}

/** Call to confirm the demo the day before it. The form only allows days from tomorrow on, so this is never in the past. */
export const demoFollowUp = (demoOn: string) => new Date(Date.parse(`${demoOn}T00:00:00Z`) - 86400000).toISOString().slice(0, 10)

/** Demo class times. ponytail: fixed list; move to Settings if the timings change often. */
export const DEMO_SLOTS = ["10:00 am", "11:00 am", "12:00 pm", "2:00 pm", "3:00 pm", "4:00 pm", "5:00 pm"]
export const DEMO_DAYS_AHEAD = 14

/** yyyy-mm-dd from tomorrow up to DEMO_DAYS_AHEAD days ahead (IST), not a Sunday (centre closed, see SITE_HOURS). */
export function demoDayOk(day: string, now = new Date()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= istDatePlus(1, now) && day <= istDatePlus(DEMO_DAYS_AHEAD, now) && new Date(`${day}T00:00:00Z`).getUTCDay() !== 0
}

/** "Sat 20 Dec" */
export const shortDay = (day: string) => new Date(`${day}T00:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })
