"use client"

import { useActionState, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, CalendarClock, CheckCircle2, ChevronDown, GraduationCap, Search, X } from "lucide-react"
import { DEMO_DAYS_AHEAD, DEMO_SLOTS } from "@/lib/followup"
import { istDatePlus } from "@/lib/reminders"
import { submitEnquiry, type EnquiryState } from "./actions"
import { WhatsAppIcon } from "@/components/icons/whatsapp"
import { trackLead } from "@/components/analytics"

type Course = { id: string; title: string }
type Group = { category: string; courses: Course[] }

const MAX = 10
const BATCHES = ["Morning", "Afternoon", "Evening", "Weekend", "Flexible"]
const MODES = ["Classroom", "Online", "Either"]
const HEARD = ["News Paper", "TV/Banners", "Presentations", "Social media", "Friend or relative", "Google search", "Other"]

const INPUT =
  "mt-1.5 block w-full rounded-lg border border-line bg-paper-card px-3.5 py-3 text-base text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-ink aria-[invalid=true]:border-brand"
const LABEL = "block text-sm font-medium text-ink"
const HINT = "mt-1 text-sm text-ink-3"
const CHIP =
  "inline-flex cursor-pointer items-center rounded-full border border-line px-4 py-2 text-sm text-ink-2 transition-colors has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"

const OPTION =
  "flex cursor-pointer items-center gap-2 rounded-full border border-line px-4 py-2.5 transition-colors hover:border-ink/40 has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
const verifyHref = (code: string) => `https://wa.me/918638270013?text=${encodeURIComponent(`Verify CDG ${code}`)}`
const RADIO = "h-4 w-4 shrink-0 accent-[#d92d20]"

// same rules as actions.ts, so people see a problem when they leave a field instead of after sending
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
function mobileOk(raw: string) {
  let d = raw.replace(/\D/g, "")
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2)
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d)
}
const CHECKS: Record<string, (v: string) => string | undefined> = {
  name: (v) => (v.trim().length < 2 ? "Please enter the student's name." : undefined),
  phone: (v) => (!mobileOk(v) ? "Enter a 10-digit mobile number, for example 99999 00000." : undefined),
  email: (v) => (v.trim() && !EMAIL.test(v.trim()) ? "That email address doesn't look right." : undefined),
}

function Section({ n, title, sub, aside, children }: { n: number; title: string; sub?: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-t border-line p-5 first-of-type:border-t-0 sm:p-8">
      <div className="mb-5 flex items-start gap-3">
        <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-paper">{n}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold leading-7 text-ink">{title}</h2>
          {sub && <p className="text-sm text-ink-3">{sub}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Err({ id, children }: { id: string; children?: string }) {
  return children ? (
    <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-brand-deep">
      {children}
    </p>
  ) : null
}

function EnquiryFormInner({
  groups,
  initialType,
  initialCourses,
  phoneDisplay,
  whatsappHref,
  onAnother,
  demoEnabled,
  internshipEnabled,
  jobEnabled,
  from,
  me,
  referralPercent,
  referralOn,
  initialRef,
}: {
  groups: Group[]
  initialType: "enquiry" | "register" | "demo" | "internship" | "job"
  demoEnabled: boolean
  internshipEnabled: boolean
  jobEnabled: boolean
  from: string
  /** logged-in student: fills in their details */
  me?: { name: string; phone: string; email: string; qualification: string } | null
  initialCourses: string[]
  referralPercent: number
  referralOn: boolean
  initialRef: string
  phoneDisplay: string
  whatsappHref: string
  onAnother: () => void
}) {
  const [state, action, pending] = useActionState<EnquiryState, FormData>(submitEnquiry, null)
  const v = state && !state.ok ? state.values : null
  const errors = state && !state.ok ? state.errors : {}

  const [picked, setPicked] = useState<string[]>(initialCourses)
  const [type, setType] = useState<string>(v?.type ?? initialType)
  // count a sent enquiry in Google Analytics / Meta Pixel (if they are switched on)
  useEffect(() => {
    if (state?.ok) trackLead(state.type)
  }, [state])
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState(() => groups.find((g) => g.courses.some((c) => initialCourses.includes(c.id)))?.category ?? groups[0]?.category ?? "")
  // set once, when the form first shows; the server rejects a form "filled" in under a few seconds
  const [openedAt] = useState(() => Date.now())

  // live errors: start from the server's, then update as people leave a field or fix it
  const [live, setLive] = useState<Record<string, string | undefined>>({})
  const [seen, setSeen] = useState(state)
  if (seen !== state) {
    setSeen(state)
    setLive({})
  }
  const err: Record<string, string | undefined> = { ...errors, ...live }
  const clear = (k: string) => err[k] && setLive((l) => ({ ...l, [k]: undefined }))
  const onBlur = (e: React.FocusEvent<HTMLFormElement>) => {
    const t = e.target as unknown as HTMLInputElement
    const check = CHECKS[t.name]
    if (check) setLive((l) => ({ ...l, [t.name]: check(t.value) }))
  }

  const all = groups.flatMap((g) => g.courses)
  const q = query.trim().toLowerCase()
  const toggle = (id: string) => (clear("course"), setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX ? p : [...p, id])))

  if (state?.ok) {
    return (
      <div role="status" className="rounded-2xl border border-line bg-paper-raised p-8 lg:p-12">
        <CheckCircle2 className="h-10 w-10 text-brand" strokeWidth={1.5} />
        <h2 className="mt-5 font-[family-name:var(--font-display)] text-[clamp(32px,4vw,56px)] uppercase leading-[0.95] text-ink">
          {state.type === "demo" ? "Your free demo class is booked" : state.type === "internship" ? "Internship request received" : state.type === "job" ? "Job referral request received" : `Thank you, ${state.name}`}<span className="text-brand">.</span>
        </h2>
        <p className="mt-4 max-w-[52ch] text-base leading-7 text-ink-2">
          {state.type === "demo"
            ? `${state.demo ? `See you on ${state.demo} at our Noonmati centre. ` : ""}Our team will call you on +91 ${state.phone.slice(0, 5)} ${state.phone.slice(5)} the day before to confirm.`
            : state.type === "internship" || state.type === "job"
            ? `Our team will call you on +91 ${state.phone.slice(0, 5)} ${state.phone.slice(5)} to talk about the next steps.`
            : `We have your details. Our team will contact you on +91 ${state.phone.slice(0, 5)} ${state.phone.slice(5)} to talk about batches, fees and seats.`}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={onAnother} className="inline-flex h-11 items-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-[#b42318]">
            Send another enquiry
          </button>
          <Link href="/courses" className="inline-flex h-11 items-center rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink">
            Browse courses
          </Link>
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-ink/25 px-6 text-sm font-medium text-ink transition-colors hover:border-ink">
            <WhatsAppIcon className="h-4 w-4" strokeWidth={1.75} /> Chat on WhatsApp
          </a>
        </div>
        {state.verify && (
          <div className="relative mt-8 overflow-hidden rounded-2xl border border-[#25d366]/25 bg-paper-card p-6 sm:p-8">
            {/* soft green light from the bottom right corner, behind the phone */}
            <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-72 rounded-full bg-[#25d366]/15 blur-3xl" />
            <div className="relative grid items-center gap-8 md:grid-cols-[1fr_auto]">
              <div>
                <div className="flex items-center gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#25d366]/15 text-[#25d366]">
                    <GraduationCap className="size-6" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-xl font-semibold text-ink sm:text-2xl">
                    Create your <span className="text-[#25d366]">student login</span>
                  </h3>
                </div>
                <p className="mt-4 max-w-[58ch] text-sm leading-6 text-ink-2 sm:text-base sm:leading-7">
                  Optional. Track your internship and job referrals later. Tap the button, then press Send in WhatsApp. We reply with a link to set your 4-digit PIN.
                </p>
                <a
                  href={verifyHref(state.verify)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-6 text-sm font-medium text-[#0b1a10] transition-colors hover:bg-[#1fb955]"
                >
                  <WhatsAppIcon className="h-4 w-4" strokeWidth={1.75} /> Verify on WhatsApp
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-3">
                  Send it from this same number. Code:
                  <span className="rounded-full border border-[#25d366]/30 bg-[#25d366]/10 px-3 py-1 font-mono text-sm font-medium tracking-wide text-[#25d366]">CDG {state.verify}</span>
                </p>
              </div>

              {/* phone with the reply the student will get (made in Canva) */}
              <Image
                src="/images/student-login-phone.webp"
                alt=""
                width={198}
                height={280}
                className="mx-auto hidden h-[280px] w-auto drop-shadow-[0_16px_32px_rgba(0,0,0,0.45)] md:block"
              />
            </div>
          </div>
        )}
        <p className="mt-6 text-sm text-ink-3">Need us sooner? Call {phoneDisplay}.</p>
      </div>
    )
  }

  return (
    <form action={action} noValidate onBlur={onBlur} className="min-w-0 rounded-2xl border border-line bg-paper-card">
      {/* spam traps: a field people never see, and the time the form opened */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <input type="hidden" name="t" value={openedAt} />
      <input type="hidden" name="from" value={from} />

      {state && !state.ok && (state.message || Object.keys(errors).length > 0) && (
        <div role="alert" className="m-5 mb-0 rounded-lg border border-brand/30 bg-brand-soft p-4 text-sm text-brand-deep sm:m-8 sm:mb-0">
          {state.message ?? "Please fix the highlighted fields below."}
        </div>
      )}

      <Section n={1} title="What would you like to do?">
        <div className="flex flex-wrap gap-2">
          {[
            { v: "enquiry", label: "Ask about courses", sub: "Get fees, batch timings and seats" },
            ...(demoEnabled ? [{ v: "demo", label: "Free demo class", sub: "Try a class before you join" }] : []),
            { v: "register", label: "Register for a course", sub: "Reserve your place in a batch" },
            ...(internshipEnabled ? [{ v: "internship", label: "Internship", sub: "Work on real projects and gain experience" }] : []),
            ...(jobEnabled ? [{ v: "job", label: "Job referral", sub: "Companies ask us for students. We recommend ours" }] : []),
          ].map((o) => (
            <label key={o.v} className={OPTION} title={o.sub}>
              <input type="radio" name="type" value={o.v} checked={type === o.v} onChange={() => setType(o.v)} className={RADIO} />
              <span className="whitespace-nowrap text-sm font-medium text-ink">{o.label}</span>
            </label>
          ))}
        </div>
        {type === "demo" && demoEnabled && (
          <div className="mt-6 rounded-xl border border-line bg-paper-raised p-4 sm:p-5">
            <p className="flex items-center gap-2 text-sm font-medium text-ink">
              <CalendarClock aria-hidden className="h-4 w-4 text-brand" strokeWidth={1.75} /> When would you like to come?
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="demo_on" className={LABEL}>Day <span className="text-brand">*</span></label>
                <input id="demo_on" name="demo_on" type="date" min={istDatePlus(1)} max={istDatePlus(DEMO_DAYS_AHEAD)} defaultValue={v?.demo_on} onChange={() => clear("demo_on")} aria-invalid={!!err.demo_on} aria-describedby={err.demo_on ? "demo_on-err" : undefined} className={INPUT} />
                <Err id="demo_on-err">{err.demo_on}</Err>
              </div>
              <div>
                <label htmlFor="demo_slot" className={LABEL}>Time <span className="text-brand">*</span></label>
                <select id="demo_slot" name="demo_slot" defaultValue={v?.demo_slot ?? ""} onChange={() => clear("demo_slot")} aria-invalid={!!err.demo_slot} aria-describedby={err.demo_slot ? "demo_slot-err" : undefined} className={INPUT}>
                  <option value="" disabled>Choose a time</option>
                  {DEMO_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
                <Err id="demo_slot-err">{err.demo_slot}</Err>
              </div>
            </div>
            <p className={HINT}>At our Noonmati centre, Monday to Saturday. We call you the day before to confirm.</p>
          </div>
        )}
      </Section>

      <Section n={2} title="Your details">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className={LABEL}>Student&apos;s name <span className="text-brand">*</span></label>
            <input id="name" name="name" type="text" autoComplete="name" defaultValue={v?.name ?? me?.name} aria-invalid={!!err.name} aria-describedby={err.name ? "name-err" : undefined} className={INPUT} />
            <Err id="name-err">{err.name}</Err>
          </div>
          <div>
            <label htmlFor="phone" className={LABEL}>Mobile number <span className="text-brand">*</span></label>
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute left-3.5 top-[calc(0.375rem+0.8rem)] text-base text-ink-3">+91</span>
              <input id="phone" name="phone" type="tel" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number starting with 6, 7, 8 or 9" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(-10) }} autoComplete="tel-national" placeholder="99999 00000" defaultValue={v?.phone ?? me?.phone} readOnly={!!me} aria-invalid={!!err.phone} aria-describedby={err.phone ? "phone-err" : "phone-hint"} className={`${INPUT} pl-12`} />
            </div>
            {err.phone ? <Err id="phone-err">{err.phone}</Err> : <p id="phone-hint" className={HINT}>We will call or WhatsApp this number.</p>}
          </div>
          <div>
            <label htmlFor="email" className={LABEL}>Email <span className="font-normal text-ink-3">(optional)</span></label>
            <input id="email" name="email" type="email" autoComplete="email" defaultValue={v?.email ?? me?.email} aria-invalid={!!err.email} aria-describedby={err.email ? "email-err" : undefined} className={INPUT} />
            <Err id="email-err">{err.email}</Err>
          </div>
          {referralOn || initialRef ? (
            <div>
              <label htmlFor="ref" className={LABEL}>Friend&apos;s referral code <span className="font-normal text-ink-3">(optional)</span></label>
              <input id="ref" name="ref" type="text" autoComplete="off" autoCapitalize="characters" placeholder="CDG-0042" maxLength={12} defaultValue={v?.ref ?? initialRef} onChange={() => clear("ref")} aria-invalid={!!err.ref} aria-describedby={err.ref ? "ref-err" : "ref-hint"} className={`${INPUT} font-mono uppercase`} />
              {err.ref ? <Err id="ref-err">{err.ref}</Err> : <p id="ref-hint" className={HINT}>{referralPercent > 0 ? `From a CAD Desk student? You get ${referralPercent}% off your course fee when you join.` : "The student ID of the friend who told you about us."}</p>}
            </div>
          ) : null}
        </div>
      </Section>

      <Section n={3} title="Pick your courses" sub={`Choose from any track, up to ${MAX}.`} aside={<span className={`rounded-full px-2.5 py-1 text-xs font-medium ${picked.length ? "bg-brand-soft text-brand-deep" : "bg-paper-raised text-ink-3"}`}>{picked.length}/{MAX} picked</span>}>
        <fieldset aria-describedby={err.course ? "course-err" : undefined} className="min-w-0">
          <legend className="sr-only">Courses you are interested in</legend>

          {/* selections live outside the tabs so they are kept, and submitted, whichever track is showing */}
          {picked.map((id) => (
            <input key={id} type="hidden" name="course" value={id} />
          ))}

          {picked.length > 0 && (
            <ul className="mb-4 flex flex-wrap gap-2" aria-label="Selected courses">
              {picked.map((id) => (
                <li key={id}>
                  <button type="button" onClick={() => toggle(id)} className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand-soft py-1.5 pl-3.5 pr-2.5 text-sm text-brand-deep transition-colors hover:border-brand" aria-label={`Remove ${all.find((c) => c.id === id)?.title}`}>
                    {all.find((c) => c.id === id)?.title} <X aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className={`overflow-hidden rounded-xl border ${err.course ? "border-brand" : "border-line"}`}>
            <div className="relative border-b border-line">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" strokeWidth={1.75} />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search all courses" aria-label="Search all courses" className="block w-full bg-transparent py-3 pl-10 pr-3.5 text-base text-ink outline-none placeholder:text-ink-3" />
            </div>

            {!q && (
              <div role="tablist" aria-label="Course tracks" className="flex gap-1 overflow-x-auto border-b border-line px-2 [scrollbar-width:none]">
                {groups.map((g, i) => {
                  const n = g.courses.filter((c) => picked.includes(c.id)).length
                  const on = g.category === tab
                  return (
                    <button
                      key={g.category}
                      id={`tab-${i}`}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      aria-controls="course-panel"
                      tabIndex={on ? 0 : -1}
                      onClick={() => setTab(g.category)}
                      onKeyDown={(e) => {
                        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
                        e.preventDefault()
                        const next = groups[(i + (e.key === "ArrowRight" ? 1 : groups.length - 1)) % groups.length]
                        setTab(next.category)
                        document.getElementById(`tab-${groups.indexOf(next)}`)?.focus()
                      }}
                      className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm whitespace-nowrap transition-colors ${on ? "border-brand font-medium text-ink" : "border-transparent text-ink-3 hover:text-ink"}`}
                    >
                      {g.category}
                      {n > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs font-medium text-white">{n}</span>}
                    </button>
                  )
                })}
              </div>
            )}

            <div id="course-panel" role={q ? undefined : "tabpanel"} aria-labelledby={q ? undefined : `tab-${groups.findIndex((g) => g.category === tab)}`} className="max-h-[360px] overflow-y-auto p-2">
              {(q ? groups : groups.filter((g) => g.category === tab)).map((g) => {
                const shown = g.courses.filter((c) => !q || c.title.toLowerCase().includes(q))
                if (!shown.length) return null
                return (
                  <div key={g.category} className="mb-3 last:mb-0">
                    {q && <p className="px-2 pb-1 pt-2 text-xs font-medium text-ink-3">{g.category}</p>}
                    <div className="grid gap-1 sm:grid-cols-2">
                      {shown.map((c) => {
                        const on = picked.includes(c.id)
                        const full = !on && picked.length >= MAX
                        return (
                          <label key={c.id} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${on ? "bg-brand-soft text-ink" : full ? "cursor-not-allowed text-ink-3 opacity-60" : "cursor-pointer text-ink-2 hover:bg-paper-raised"}`}>
                            <input type="checkbox" checked={on} disabled={full} onChange={() => toggle(c.id)} className="h-4 w-4 shrink-0 accent-[#d92d20]" />
                            {c.title}
                          </label>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
              {q && !groups.some((g) => g.courses.some((c) => c.title.toLowerCase().includes(q))) && <p className="p-3 text-sm text-ink-3">No course matches &quot;{query}&quot;. Try another word, or clear the search.</p>}
            </div>
          </div>
          {picked.length >= MAX && <p className={HINT}>You have picked the maximum of {MAX} courses. Remove one to pick another.</p>}
          <Err id="course-err">{err.course}</Err>
        </fieldset>
      </Section>

      <details className="group border-t border-line" open={!!(v && (v.qualification || v.batch || v.mode || v.message || v.heard.length))}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:px-8 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block text-base font-medium text-ink">A bit more about you <span className="font-normal text-ink-3">(optional)</span></span>
            <span className="mt-0.5 block text-sm text-ink-3">Studies, batch, how you want to learn. Helps us call you with the right answers.</span>
          </span>
          <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-ink-3 transition-transform group-open:rotate-180" strokeWidth={1.75} />
        </summary>
        <div className="space-y-6 px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="qualification" className={LABEL}>Current studies or qualification</label>
              <input id="qualification" name="qualification" type="text" placeholder="e.g. 12th pass, B.Tech Civil" defaultValue={v?.qualification ?? me?.qualification} className={INPUT} />
            </div>
            <div>
              <label htmlFor="batch" className={LABEL}>Preferred batch</label>
              <select id="batch" name="batch" defaultValue={v?.batch ?? ""} className={INPUT}>
                <option value="">No preference</option>
                {BATCHES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>

          <fieldset>
            <legend className={LABEL}>How would you like to learn?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {MODES.map((m) => (
                <label key={m} className={CHIP}>
                  <input type="radio" name="mode" value={m} defaultChecked={v?.mode === m} className="sr-only" />
                  {m === "Either" ? "Either is fine" : m}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="message" className={LABEL}>Anything else we should know?</label>
            <textarea id="message" name="message" rows={3} maxLength={500} placeholder="Preferred timings, questions about a course…" defaultValue={v?.message} className={INPUT} />
          </div>

          <fieldset>
            <legend className={LABEL}>How did you hear about us?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {HEARD.map((h) => (
                <label key={h} className={CHIP}>
                  <input type="checkbox" name="heard" value={h} defaultChecked={v?.heard.includes(h)} className="sr-only" />
                  {h}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </details>

      <div className="rounded-b-2xl border-t border-line bg-paper-raised p-5 sm:px-8 sm:py-6">
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-ink-2">
          <input type="checkbox" name="consent" onChange={(e) => e.target.checked && clear("consent")} aria-invalid={!!err.consent} aria-describedby={err.consent ? "consent-err" : undefined} className="mt-1 h-4 w-4 shrink-0 accent-[#d92d20]" />
          <span>
            I agree that CAD Desk Guwahati may contact me about this enquiry by phone or WhatsApp. If the student is under 18, I am their parent or guardian. See the <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">Privacy Policy</Link>.
          </span>
        </label>
        <Err id="consent-err">{err.consent}</Err>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button type="submit" disabled={pending} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-8 text-base font-medium text-white transition-colors hover:bg-[#b42318] disabled:opacity-60 sm:w-auto">
            {pending ? "Sending…" : <>Send my details <ArrowRight aria-hidden className="h-4 w-4" strokeWidth={2} /></>}
          </button>
          <p className="text-center text-sm text-ink-3 sm:text-right">We reply within one working day.</p>
        </div>
      </div>
    </form>
  )
}

/**
 * The form, plus a way back to it. After a send the thank-you card replaces the form; "Send another enquiry" gives
 * a brand-new, empty form (a new key makes React start the form's state again, including the ticked courses).
 */
export function EnquiryForm(props: Omit<Parameters<typeof EnquiryFormInner>[0], "onAnother">) {
  const [round, setRound] = useState(0)
  return (
    <EnquiryFormInner
      key={round}
      {...props}
      onAnother={() => {
        setRound((r) => r + 1)
        window.scrollTo({ top: 0, behavior: "smooth" })
      }}
    />
  )
}
