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
