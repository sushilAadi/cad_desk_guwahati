// Self-check for lib/clean-name.ts. Run: node scripts/check-names.mjs
import assert from "node:assert/strict"
import { cleanName } from "../lib/clean-name.ts"

assert.equal(cleanName("🫯"), null)
assert.equal(cleanName("123 !!"), null)
assert.equal(cleanName("AR_ADARSH"), "AR ADARSH")
assert.equal(cleanName("Anuj bharali ✨"), "Anuj bharali")
assert.equal(cleanName("प्रीतम"), "प्रीतम")
assert.equal(cleanName("M. D'Souza-Roy"), "M. D'Souza-Roy")
console.log("names ok")
