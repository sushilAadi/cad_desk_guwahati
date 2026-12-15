// Friend referrals: a student's ID (CDG-0042) is their referral code. Pure, so scripts/check-referral.mjs can test it.

/** "CDG-0042", "cdg 42", "CDG0042" -> 42. Anything else -> null. */
export function parseReferralCode(raw: string): number | null {
  const m = raw.trim().match(/^CDG[-\s]?0*(\d{1,6})$/i)
  return m ? Number(m[1]) || null : null
}

export const referralCode = (code: number) => `CDG-${String(code).padStart(4, "0")}`
