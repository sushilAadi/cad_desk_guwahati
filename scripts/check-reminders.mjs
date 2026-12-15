// Self-check for the reminder date maths. Run: node scripts/check-reminders.mjs
import assert from "node:assert/strict"
import { classText, feeText, istDatePlus, lastMessaged, nextClassReminder, waPhone } from "../lib/reminders.ts"

const now = new Date("2026-12-15T06:00:00Z") // 11:30 IST
assert.equal(nextClassReminder(null, 3, now), null)
assert.equal(nextClassReminder("2026-12-11T06:00:00Z", 3, now), null) // 4 days ago, gap 3: allowed
assert.equal(nextClassReminder("2026-12-14T06:00:00Z", 3, now)?.toISOString(), "2026-12-17T06:00:00.000Z")
assert.equal(lastMessaged("2026-12-15T01:00:00Z", now), "Messaged today · 15 Dec")
assert.equal(lastMessaged("2026-12-14T19:00:00Z", now), "Messaged today · 15 Dec") // 00:30 IST on the 15th
assert.equal(lastMessaged("2026-12-13T06:00:00Z", now), "Messaged 2 days ago · 13 Dec")
assert.equal(istDatePlus(15, now), "2026-12-30")
assert.equal(waPhone("98765 43210"), "919876543210")
assert.equal(waPhone("919876543210"), "919876543210")
for (const t of [classText("Rahul", "AutoCAD"), feeText("Rahul", "AutoCAD", 5000, "2026-12-30")])
  assert.ok(t.endsWith("or call us on +91 86382 70013 in case of any issue."))
assert.ok(feeText("R", "C", 12500, "2026-12-30").includes("₹12,500") && feeText("R", "C", 1, "2026-12-30").includes("due 30 Dec"))
console.log("reminders: ok")
