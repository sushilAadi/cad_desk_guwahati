// Self-check for lib/referral.ts. Run: node scripts/check-referral.mjs
import assert from "node:assert/strict"
import { parseReferralCode, referralCode } from "../lib/referral.ts"

assert.equal(parseReferralCode("CDG-0042"), 42)
assert.equal(parseReferralCode(" cdg 42 "), 42)
assert.equal(parseReferralCode("CDG0042"), 42)
assert.equal(parseReferralCode("CDG-0000"), null)
assert.equal(parseReferralCode("42"), null)
assert.equal(parseReferralCode("CDG-42; drop"), null)
assert.equal(referralCode(42), "CDG-0042")
assert.equal(referralCode(12345), "CDG-12345")
console.log("referral ok")

// reward rules
import { paidSoFar, rewardState } from "../lib/referral.ts"
const L = (x) => ({ status: "Enrolled", course_fee: 3800, fee_due: 1900, referral_reward: 380, reward_given_at: null, ...x })
assert.deepEqual(paidSoFar(3800, 1900), { paid: 1900, paidPct: 50 })
assert.deepEqual(paidSoFar(3800, null), { paid: 3800, paidPct: 100 })
assert.deepEqual(paidSoFar(3800, 9999), { paid: 0, paidPct: 0 }) // pending can't make paid negative
assert.equal(rewardState(L({}), 0, 5).kind, "ready") // exactly half paid
assert.equal(rewardState(L({ fee_due: 1901 }), 0, 5).kind, "waiting") // a rupee short
assert.equal(rewardState(L({ fee_due: null }), 0, 5).kind, "ready") // fully paid
assert.equal(rewardState(L({ status: "Contacted" }), 0, 5).kind, "not_joined")
assert.equal(rewardState(L({ status: "Lost", fee_due: null }), 0, 5).kind, "not_joined")
assert.equal(rewardState(L({ status: "Completed", fee_due: 0 }), 0, 5).kind, "ready")
assert.equal(rewardState(L({ course_fee: null }), 0, 5).kind, "no_fee")
assert.equal(rewardState(L({ referral_reward: 0 }), 0, 5).kind, "no_reward")
assert.equal(rewardState(L({}), 5, 5).kind, "limit") // 5 already given, cap 5
assert.equal(rewardState(L({}), 4, 5).kind, "ready")
assert.equal(rewardState(L({}), 50, 0).kind, "ready") // cap 0 = no limit
assert.equal(rewardState(L({ reward_given_at: "2026-12-20T05:00:00Z" }), 9, 5).kind, "given") // given stays given
assert.equal(rewardState(L({}), 0, 5).amount, 380)
console.log("reward rules ok")
