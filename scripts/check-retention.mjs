// Self-check for lib/retention.ts. Run: node scripts/check-retention.mjs
import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// Compile the TS file to plain JS with the TypeScript compiler the project already has.
const out = mkdtempSync(join(tmpdir(), "ret-"))
execFileSync("npx", ["tsc", "lib/retention.ts", "--outDir", out, "--module", "es2022", "--target", "es2022", "--skipLibCheck"], { stdio: "inherit" })
writeFileSync(join(out, "package.json"), '{"type":"module"}')
const { retention } = await import(join(out, "retention.js"))

const day = (s) => s + "T00:00:00.000Z"
const ymd = (r) => (r.keep ? "keep" : r.deleteOn.toISOString().slice(0, 10))
const lead = (o) => ({ status: "New", completed_at: null, fee_due: null, created_at: day("2026-01-01"), updated_at: day("2026-01-01"), ...o })
const stu = (o) => ({ job: "none", job_left_at: null, created_at: day("2026-01-01"), updated_at: day("2026-01-01"), ...o })
const done = { status: "Completed", completed_at: day("2027-01-01") }

assert.equal(ymd(retention([lead({ ...done, fee_due: 5000 })], stu())), "keep", "fee pending keeps")
assert.equal(ymd(retention([lead({ status: "Enrolled" })], stu())), "keep", "still learning keeps")
assert.equal(ymd(retention([lead(done), lead({ status: "Enrolled" })], stu())), "keep", "one course still Enrolled keeps")
assert.equal(ymd(retention([lead(done)], stu())), "2027-05-01", "completed, not on job list: 4 months")
assert.equal(ymd(retention([lead(done)], stu({ job: "yes" }))), "2028-07-01", "on job list: 18 months")
assert.equal(ymd(retention([lead(done)], stu({ job_left_at: day("2027-06-01") }))), "2027-10-01", "left job list: 4 months after leaving")
assert.equal(ymd(retention([lead(done)], stu({ job_left_at: day("2028-05-01") }))), "2028-07-01", "left late: capped at 18 months")
assert.equal(ymd(retention([lead(done)], stu({ job_left_at: day("2026-12-01") }))), "2027-05-01", "left before completing: 4 months after completion")
assert.equal(ymd(retention([lead({ status: "Completed", completed_at: null })], stu())), "keep", "missing completed date keeps")
assert.equal(ymd(retention([lead({ updated_at: day("2026-03-01") })], null)), "2028-03-01", "never joined: 2 years after last contact")
assert.equal(ymd(retention([lead({ status: "Lost" })], stu({ updated_at: day("2026-06-01") }))), "2028-06-01", "login only: 2 years after last account activity")
assert.equal(ymd(retention([lead(done), lead({ created_at: day("2027-03-01"), updated_at: day("2027-03-01") })], stu())), "2029-03-01", "new enquiry after course: 2 years")

assert.equal(ymd(retention([lead(done), lead({ request_type: "job", created_at: day("2027-02-01"), updated_at: day("2027-02-01") })], stu({ job: "yes" }))), "2028-07-01", "open job request lead does not extend")
assert.equal(ymd(retention([lead(done), lead({ request_type: "job", status: "Enrolled" })], stu({ job: "yes" }))), "2028-07-01", "job lead marked Enrolled is not a course")
assert.equal(ymd(retention([lead(done)], stu({ internship: "doing" }))), "keep", "internship ongoing keeps")
assert.equal(ymd(retention([lead(done)], stu({ internship: "done" }))), "2027-05-01", "internship done: normal rule")

console.log("retention: ok")
