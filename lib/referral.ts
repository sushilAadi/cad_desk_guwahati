// Friend referrals: a student's ID (CDG-0042) is their referral code. Pure, so scripts/check-referral.mjs can test it.

/** "CDG-0042", "cdg 42", "CDG0042" -> 42. Anything else -> null. */
export function parseReferralCode(raw: string): number | null {
  const m = raw.trim().match(/^CDG[-\s]?0*(\d{1,6})$/i)
  return m ? Number(m[1]) || null : null
}

export const referralCode = (code: number) => `CDG-${String(code).padStart(4, "0")}`

/** Statuses that count as "joined a course". */
export const JOINED_STATUSES = ["Enrolled", "Completed"]

/** Friend must have paid at least this much of their course fee before the referrer's reward can be given. */
export const REWARD_PAID_PERCENT = 50

export type RewardLead = { status: string; course_fee?: number | null; fee_due?: number | null; referral_reward?: number | null; reward_given_at?: string | null }
export type RewardState =
  | { kind: "given"; on: string }
  | { kind: "not_joined" }
  | { kind: "no_fee" }
  | { kind: "no_reward" }
  | { kind: "waiting"; paid: number; paidPct: number }
  | { kind: "limit"; cap: number }
  | { kind: "ready"; paid: number; paidPct: number; amount: number }

/** How much of the course fee is paid: course fee minus what is still pending. */
export function paidSoFar(courseFee: number, feeDue: number | null | undefined) {
  const paid = Math.max(0, courseFee - Math.min(feeDue ?? 0, courseFee))
  return { paid, paidPct: courseFee ? Math.floor((paid * 100) / courseFee) : 0 }
}

/**
 * Can the referrer's reward be given for this referred lead?
 * givenByReferrer: rewards already given to the same referrer (for other friends). cap 0 = no limit.
 * The same function runs on the Leads page and in the server action, so the button and the check agree.
 */
export function rewardState(l: RewardLead, givenByReferrer: number, cap: number): RewardState {
  if (l.reward_given_at) return { kind: "given", on: l.reward_given_at }
  if (!JOINED_STATUSES.includes(l.status)) return { kind: "not_joined" }
  if (!l.course_fee) return { kind: "no_fee" }
  if (!l.referral_reward) return { kind: "no_reward" }
  const p = paidSoFar(l.course_fee, l.fee_due)
  if (p.paidPct < REWARD_PAID_PERCENT) return { kind: "waiting", ...p }
  if (cap > 0 && givenByReferrer >= cap) return { kind: "limit", cap }
  return { kind: "ready", ...p, amount: l.referral_reward }
}
