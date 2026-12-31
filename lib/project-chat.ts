import { SITE_CONTACT_PHONE } from "@/lib/site"

/** WhatsApp chat for someone who wants a project made. */
export const projectChat = `https://wa.me/${SITE_CONTACT_PHONE.replace("+", "")}?text=${encodeURIComponent("Hello CAD Desk, I have a project I would like you to make.")}`
