import "server-only"
import { after } from "next/server"
import { getFlags, getNumber } from "@/lib/flags"
import { sendWhatsAppTemplate } from "@/lib/whatsapp/send"

/** Indian mobile: accepts 99999 00000, +91 99999 00000, 099999 00000. Returns the 10 digits, or null. */
export function indianMobile(raw: string): string | null {
  let d = raw.replace(/\D/g, "")
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2)
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d) ? d : null
}

/**
 * WhatsApp the office phone about a NEW lead. Template `new_lead_alert` (approved text):
 *   New {{1}} received at CAD Desk. / Name: {{2}} / Phone: {{3}} / Course: {{4}} / Came from: {{5}} / Please call them soon.
 * kind = "enquiry", "registration", "free demo class booking", "internship request", "job referral request", "WhatsApp enquiry", "callback request".
 * Runs after the response, never throws, so a failed alert can't hold up or break saving the lead.
 * Off, or no office number set = nothing is sent.
 */
export function alertNewLead(lead: { kind: string; name: string; phone: string; courses: string; source: string }) {
  const run = async () => {
    try {
      const [flags, office] = await Promise.all([getFlags(), getNumber("office_alert_phone")])
      if (!flags.lead_alert || !office) return
      const to = String(office)
      if (lead.phone.replace(/\D/g, "").slice(-10) === to.slice(-10)) return // never alert for the office number itself
      const res = await sendWhatsAppTemplate(to, "new_lead_alert", "en", [
        lead.kind,
        lead.name.replace(/\s+/g, " ").trim().slice(0, 60) || "Unknown",
        lead.phone.replace(/\D/g, "").slice(-10),
        lead.courses.replace(/\s+/g, " ").trim().slice(0, 150) || "Not chosen",
        lead.source,
      ])
      if (!res.ok) console.error("[lead-alert] not sent:", res.error)
    } catch (e) {
      console.error("[lead-alert] failed:", e instanceof Error ? e.message : e)
    }
  }
  try {
    after(run)
  } catch {
    void run() // not inside a request: fire and forget
  }
}
