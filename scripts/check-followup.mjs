// Self-check for lib/followup.ts. Run: node scripts/check-followup.mjs
import assert from "node:assert/strict"
import { demoDayOk, demoFollowUp, followUpAfterStatus } from "../lib/followup.ts"

const now = new Date("2026-12-15T20:00:00Z") // 01:30 IST on the 16th
assert.equal(followUpAfterStatus("No Answer", "2026-12-30", now), "2026-12-17")
assert.equal(followUpAfterStatus("Call Back", null, now), "2026-12-17")
assert.equal(followUpAfterStatus("Call Back", "2026-12-20", now), "2026-12-20")
assert.equal(followUpAfterStatus("Join Later", "2026-12-17", now), "2027-01-15") // "tomorrow" is not a joining date
assert.equal(followUpAfterStatus("Join Later", "2027-02-01", now), "2027-02-01")
for (const s of ["Enrolled", "Completed", "Lost", "Wrong Number"]) assert.equal(followUpAfterStatus(s, "2026-12-20", now), null)
assert.equal(followUpAfterStatus("Contacted", "2026-12-20", now), undefined)
assert.equal(demoFollowUp("2027-01-01"), "2026-12-31")
assert.equal(demoDayOk("2026-12-16", now), false) // today in IST
assert.equal(demoDayOk("2026-12-17", now), true)
assert.equal(demoDayOk("2026-12-30", now), true)
assert.equal(demoDayOk("2026-12-31", now), false) // 15 days ahead
assert.equal(demoDayOk("17-12-2026", now), false)
assert.equal(demoDayOk("2026-12-20", now), false) // Sunday
console.log("followup ok")
