import "server-only"
import { createHash } from "node:crypto"

/** One-way code for a phone ("91" + 10 digits). Stored after a person's data is deleted; the number itself is not kept. */
export const seenPhoneHash = (phone: string) => createHash("sha256").update(`cad-desk-ref:${phone}`).digest("hex")
