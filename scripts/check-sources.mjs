// Self-check for lib/sources.ts. Run: node scripts/check-sources.mjs
import assert from "node:assert/strict"
import { sourceReport } from "../lib/sources.ts"

const r = sourceReport([
  { sources: ["Website Form", "Google search"], channel: "Website", source_page: "/courses/autocad", status: "Enrolled", referred_by: null },
  { sources: ["Website Form", "Google search", "Social media"], channel: "Website", source_page: "/courses/autocad", status: "New", referred_by: null },
  { sources: ["Website Form"], channel: "Website", source_page: "/", status: "Completed", referred_by: "s1" },
  { sources: null, channel: "WhatsApp", source_page: null, status: "Lost", referred_by: null },
])
assert.equal(r.total, 4)
assert.equal(r.joined, 2)
assert.deepEqual(r.heard.find((s) => s.name === "Google search"), { name: "Google search", leads: 2, joined: 1, rate: 50 })
assert.deepEqual(r.heard.find((s) => s.name === "Referral code"), { name: "Referral code", leads: 1, joined: 1, rate: 100 })
assert.equal(r.heard.find((s) => s.name === "Didn't say").leads, 1)
assert.ok(!r.heard.some((s) => s.name === "Website Form"))
assert.equal(r.pages.find((s) => s.name === "Course: autocad").leads, 2)
assert.equal(r.pages.find((s) => s.name === "Home page").joined, 1)
assert.equal(r.pages.find((s) => s.name === "WhatsApp (no page)").leads, 1)
assert.deepEqual(r.channels[0], { name: "Website", leads: 3, joined: 2, rate: 67 })
console.log("sources ok")
