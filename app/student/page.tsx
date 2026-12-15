import { CheckCircle2, Clock } from "lucide-react"

import { currentStudent, studentId } from "@/lib/student"
import { ask, logout } from "./actions"
import { DetailsForm, LoginPanel } from "./forms"

const BTN = "inline-flex h-11 items-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-[#b42318]"
const QUIET = "inline-flex h-11 items-center rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink"

function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-sm text-ink-2">
      <Clock className="h-4 w-4 text-ink-3" strokeWidth={1.75} /> {children}
    </p>
  )
}
function Done({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-sm text-ink">
      <CheckCircle2 className="h-4 w-4 text-brand" strokeWidth={1.75} /> {children}
    </p>
  )
}

export default async function StudentPage() {
  const me = await currentStudent()

  if (!me) {
    return (
      <>
        <h1 className="text-3xl font-semibold text-ink">Student login</h1>
        <p className="mt-2 mb-6 text-ink-2">For CAD Desk students: keep your details up to date and follow your internship and job referrals.</p>
        <LoginPanel />
      </>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-ink">{me.name}</h1>
          <p className="mt-1 font-mono text-sm text-ink-3">
            {studentId(me.code)} · +91 {me.phone.slice(2, 7)} {me.phone.slice(7)}
          </p>
        </div>
        <form action={logout}>
          <button className="text-sm text-ink-2 underline underline-offset-2">Log out</button>
        </form>
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-paper-card p-6">
        <h2 className="text-lg font-semibold text-ink">Internship</h2>
        <div className="mt-4">
          {me.internship === "none" && (
            <form action={ask.bind(null, "internship_join")}>
              <p className="mb-4 text-sm text-ink-2">Doing or planning an internship with us? Let us know.</p>
              <button className={BTN}>I want to do an internship</button>
            </form>
          )}
          {me.internship === "requested" && <Waiting>Request sent. Our team will confirm your internship.</Waiting>}
          {me.internship === "doing" && (
            <form action={ask.bind(null, "internship_done")}>
              <p className="mb-4 text-sm text-ink-2">Your internship is in progress. Tap this when you finish it.</p>
              <button className={BTN}>I&apos;ve completed my internship</button>
            </form>
          )}
          {me.internship === "done_requested" && <Waiting>Waiting for our team to confirm your internship is complete.</Waiting>}
          {me.internship === "done" && <Done>Internship completed</Done>}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-paper-card p-6">
        <h2 className="text-lg font-semibold text-ink">Job referrals</h2>
        <p className="mt-1 text-sm text-ink-2">Companies ask us for trained students. We recommend students from our job referral list.</p>
        <div className="mt-4">
          {(me.job === "none" || me.job === "no") && (
            <form action={ask.bind(null, "job")}>
              {me.job === "no" && <p className="mb-3 text-sm text-ink-2">Your last request was not approved. Call us on +91 86382 70013 to talk about it.</p>}
              <button className={me.internship === "done" ? BTN : QUIET}>Join job referrals</button>
            </form>
          )}
          {me.job === "requested" && <Waiting>Request sent. Our team will review it.</Waiting>}
          {me.job === "yes" && <Done>You are on our job referral list</Done>}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-line bg-paper-card p-6">
        <h2 className="mb-4 text-lg font-semibold text-ink">My details</h2>
        <DetailsForm s={me} />
      </section>
    </>
  )
}
