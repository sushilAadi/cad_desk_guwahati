import { ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock, GraduationCap, Wrench } from "lucide-react"

import { currentStudent, studentId } from "@/lib/student"
import { ask, logout } from "./actions"
import { DetailsForm, LoginPanel } from "./forms"

const CELL = "border-line p-6 sm:p-8"
const LABEL = "flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink"
const BTN = "inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-paper-card px-3 text-sm font-medium text-ink transition-colors hover:border-ink/40"

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()))
  return h < 12 ? "Good morning!" : h < 17 ? "Good afternoon!" : "Good evening!"
}
const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")

function Status({ waiting, children }: { waiting?: boolean; children: React.ReactNode }) {
  const Icon = waiting ? Clock : CheckCircle2
  return (
    <p className="flex items-center gap-2 text-sm text-ink-2">
      <Icon className={`h-4 w-4 ${waiting ? "text-ink-3" : "text-[#16a34a]"}`} strokeWidth={1.75} /> {children}
    </p>
  )
}

/** One card in the right column, like the "Experiments" cards. */
function Card({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-paper-card p-5">
      <h3 className="text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-0.5 text-sm text-ink-3">{sub}</p>
      <div className="mt-4">{children}</div>
    </div>
  )
}

export default async function StudentPage() {
  const me = await currentStudent()

  if (!me) {
    return (
      <div className="max-w-[560px]">
        <h1 className="text-3xl font-semibold text-ink">Student login</h1>
        <p className="mt-2 mb-6 text-ink-2">For CAD Desk students: keep your details up to date and follow your internship and job referrals.</p>
        <LoginPanel />
      </div>
    )
  }

  const first = me.name.split(/\s+/)[0]!.toLowerCase()
  const skills = (me.skills ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean)

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-paper">
      {/* Row 1: big name + greeting | student id */}
      <div className="grid md:grid-cols-[2fr_1fr]">
        <div className={`${CELL} relative border-b md:border-r`}>
          <span className="absolute right-6 top-6 rounded-full rounded-bl-sm bg-[#16a34a] px-3 py-1 text-sm font-medium text-white sm:right-10 sm:top-8">
            {greeting()}
          </span>
          <p className="mt-8 font-[family-name:var(--font-display)] text-[clamp(56px,11vw,128px)] leading-[0.85] tracking-[-0.03em] text-ink">
            {first}
            <span className="text-brand">.</span>
          </p>
        </div>
        <div className={`${CELL} flex flex-col justify-between gap-6 border-b`}>
          <div className="flex items-center justify-between">
            <span className={LABEL}>Student ID</span>
            <form action={logout}>
              <button className="text-sm text-ink-3 underline underline-offset-2 hover:text-ink">Log out</button>
            </form>
          </div>
          <div className="border-t border-line pt-4">
            <p className="font-mono text-2xl font-medium text-ink">{studentId(me.code)}</p>
            <p className="mt-1 text-sm text-ink-3">
              +91 {me.phone.slice(2, 7)} {me.phone.slice(7)}
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: about | photo | status cards */}
      <div className="grid md:grid-cols-[1fr_1fr_1fr]">
        <div className={`${CELL} border-b md:border-r`}>
          <h2 className="text-4xl font-semibold tracking-tight text-ink">About me</h2>
          <p className="mt-4 text-base leading-7 text-ink-2">
            I&apos;m {me.name}
            {me.course ? (
              <>
                , learning <span className="text-ink underline decoration-[#16a34a] decoration-2 underline-offset-4">{me.course}</span>
              </>
            ) : null}{" "}
            at CAD Desk Guwahati.
          </p>
          {me.qualification && <p className="mt-3 text-base leading-7 text-ink-2">Qualification: {me.qualification}</p>}
          {me.email && <p className="mt-3 text-sm text-ink-3">{me.email}</p>}
          <a href="#details" className={`${BTN} mt-6`}>
            Edit details <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </a>
        </div>

        <div className={`${CELL} grid place-items-center border-b md:border-r`}>
          <div className="relative grid aspect-[4/5] w-full max-w-[260px] place-items-center rounded-2xl bg-ink text-paper shadow-sm">
            <span className="font-[family-name:var(--font-display)] text-[96px] leading-none">{initials(me.name)}</span>
            <span className="absolute bottom-4 left-4 font-mono text-xs text-paper/70">{studentId(me.code)}</span>
          </div>
        </div>

        <div className={`${CELL} space-y-3 border-b bg-[radial-gradient(var(--color-line)_1px,transparent_1px)] [background-size:16px_16px]`}>
          <span className={LABEL}>
            <GraduationCap className="h-4 w-4 text-[#16a34a]" strokeWidth={1.75} /> My progress
          </span>

          <Card title="Internship" sub="Real projects while you learn">
            {me.internship === "none" && (
              <form action={ask.bind(null, "internship_join")}>
                <button className={BTN}>I want to do an internship</button>
              </form>
            )}
            {me.internship === "requested" && <Status waiting>Request sent. We will confirm.</Status>}
            {me.internship === "doing" && (
              <form action={ask.bind(null, "internship_done")}>
                <button className={BTN}>I&apos;ve completed my internship</button>
              </form>
            )}
            {me.internship === "done_requested" && <Status waiting>Waiting for us to confirm.</Status>}
            {me.internship === "done" && <Status>Internship completed</Status>}
          </Card>

          <Card title="Job referrals" sub="Companies ask us for trained students">
            {(me.job === "none" || me.job === "no") && (
              <form action={ask.bind(null, "job")}>
                {me.job === "no" && <p className="mb-2 text-sm text-ink-3">Not approved last time. Call +91 86382 70013.</p>}
                <button className={BTN}>
                  <BriefcaseBusiness className="h-3.5 w-3.5" strokeWidth={1.75} /> Join job referrals
                </button>
              </form>
            )}
            {me.job === "requested" && <Status waiting>Request sent. We will review it.</Status>}
            {me.job === "yes" && <Status>On our job referral list</Status>}
          </Card>
        </div>
      </div>

      {/* Row 3: skills | details form */}
      <div className="grid md:grid-cols-[1fr_2fr]">
        <div className={`${CELL} border-b md:border-b-0 md:border-r`}>
          <span className={LABEL}>
            <Wrench className="h-4 w-4 text-[#16a34a]" strokeWidth={1.75} /> Skills
          </span>
          {skills.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {skills.map((s) => (
                <li key={s} className="rounded-full border border-line px-3 py-1 text-sm text-ink-2">{s}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-ink-3">Add the software you know, like AutoCAD or Revit. Companies look at this first.</p>
          )}
        </div>
        <div id="details" className={`${CELL} scroll-mt-24`}>
          <h2 className="mb-5 text-xl font-semibold text-ink">My details</h2>
          <DetailsForm s={me} />
        </div>
      </div>
    </div>
  )
}
