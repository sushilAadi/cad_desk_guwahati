// WhatsApp reminders for enrolled students. Pure helpers, used by the admin page and its server actions.

const CALL = "or call us on +91 86382 70013 in case of any issue."
const DAY = 86400000

const istDay = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })

/** When the next "missed class" reminder is allowed, or null if it is allowed now. */
export function nextClassReminder(lastIso: string | null, gapDays: number, now = new Date()): Date | null {
  if (!lastIso) return null
  const next = new Date(new Date(lastIso).getTime() + gapDays * DAY)
  return next > now ? next : null
}

/** "Messaged today · 13 Dec", "Messaged 2 days ago · 13 Dec" */
export function lastMessaged(iso: string, now = new Date()): string {
  const key = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) // yyyy-mm-dd in IST
  const days = Math.round((Date.parse(key(now)) - Date.parse(key(new Date(iso)))) / DAY)
  const ago = days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`
  return `Messaged ${ago} · ${istDay(new Date(iso))}`
}

export const dayLabel = (d: Date | string) => istDay(typeof d === "string" ? new Date(d) : d)

/** Today + n days as yyyy-mm-dd (IST), for <input type="date">. */
export const istDatePlus = (n: number, now = new Date()) => new Date(now.getTime() + n * DAY).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })

export const waPhone = (phone: string) => {
  const d = phone.replace(/\D/g, "")
  return d.length === 10 ? `91${d}` : d
}

export const classText = (name: string, course: string) =>
  `Hi ${name}, we missed you in your ${course} class at CAD Desk Guwahati. Please join the next class so you don't fall behind. Reply here if something is stopping you, ${CALL}`

export const feeText = (name: string, course: string, amount: number, due: string | null) =>
  `Hi ${name}, a gentle reminder from CAD Desk Guwahati: ₹${amount.toLocaleString("en-IN")} is pending for your ${course} course${due ? ` (due ${dayLabel(due)})` : ""}. Please pay at the centre, ${CALL}`

export const waLink = (phone: string, text: string) => `https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(text)}`
