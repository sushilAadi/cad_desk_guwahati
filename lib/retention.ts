/**
 * When one person's data (all enquiries + student account for one phone) may be deleted.
 * Pure, so the daily cleanup and the "your account will be deleted on" line agree.
 * Rules (also in the Privacy Policy):
 *  - fee pending, a course still Enrolled, or an internship ongoing -> keep
 *  - job / internship request leads are not courses and are ignored here
 *  - course Completed, not on job referrals   -> 4 months after completion
 *  - course Completed, on job referrals        -> 18 months after completion
 *  - left job referrals                        -> 4 months after leaving, never past 18 months after completion
 *  - never joined a course                     -> 2 years after the last contact
 * Self-check: node scripts/check-retention.mjs
 */

export type RetLead = { request_type?: string | null; status: string; completed_at: string | null; fee_due: number | null; created_at: string; updated_at?: string | null }
export type RetStudent = { internship?: string | null; job: string; job_left_at: string | null; created_at: string; updated_at?: string | null } | null

export type Retention = { keep: true; reason: string } | { keep: false; deleteOn: Date; reason: string }

const CLOSED = ["Completed", "Lost", "Wrong Number"]

export function addMonths(d: Date, n: number) {
  const x = new Date(d)
  x.setUTCMonth(x.getUTCMonth() + n)
  return x
}

const latest = (dates: (string | null | undefined)[]) =>
  new Date(Math.max(...dates.filter(Boolean).map((d) => new Date(d as string).getTime())))

export function retention(allLeads: RetLead[], student: RetStudent): Retention {
  if (allLeads.some((l) => l.fee_due != null)) return { keep: true, reason: "Fee pending" }
  if (student?.internship && ["requested", "doing", "done_requested"].includes(student.internship)) return { keep: true, reason: "Internship ongoing" }
  const leads = allLeads.filter((l) => !["job", "internship"].includes(l.request_type ?? ""))
  if (leads.some((l) => l.status === "Enrolled")) return { keep: true, reason: "Still learning" }

  // Last time this person was in touch, from open enquiries and the account.
  const open = leads.filter((l) => !CLOSED.includes(l.status))
  const contact = [...allLeads.flatMap((l) => [l.created_at, l.updated_at]), student?.created_at, student?.updated_at]
  const done = leads.filter((l) => l.status === "Completed")

  if (!done.length) return { keep: false, deleteOn: addMonths(latest(contact), 24), reason: "Never joined, no contact for 2 years" }

  if (done.some((l) => !l.completed_at)) return { keep: true, reason: "Completed date missing" }
  const completed = latest(done.map((l) => l.completed_at))
  const cap = addMonths(completed, 18)
  const onJob = student && ["yes", "requested"].includes(student.job)

  let deleteOn: Date
  let reason: string
  if (onJob) {
    deleteOn = cap
    reason = "Completed, on job referrals (1.5 years)"
  } else {
    const left = student?.job_left_at ? addMonths(new Date(student.job_left_at), 4) : null
    const base = addMonths(completed, 4)
    deleteOn = new Date(Math.min(cap.getTime(), Math.max(base.getTime(), left?.getTime() ?? 0)))
    reason = left && left > base ? "Left job referrals (4 months)" : "Completed (4 months)"
  }

  // A new enquiry after the course pushes the date out by the 2-year rule.
  if (open.length) {
    const openDate = addMonths(latest(open.flatMap((l) => [l.created_at, l.updated_at])), 24)
    if (openDate > deleteOn) return { keep: false, deleteOn: openDate, reason: "New enquiry after the course, 2 years" }
  }
  return { keep: false, deleteOn, reason }
}
