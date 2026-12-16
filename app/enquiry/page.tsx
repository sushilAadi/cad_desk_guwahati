import type { Metadata } from "next"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { SiteHeader } from "@/components/nav/site-header"
import { courseSlugs } from "@/lib/course-slug"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"
import { SITE_CONTACT_PHONE, SITE_CONTACT_PHONE_DISPLAY } from "@/lib/site"
import { getFlags, getReferral } from "@/lib/flags"
import { EnquiryForm } from "./enquiry-form"
import { currentStudent } from "@/lib/student"

export const metadata: Metadata = {
  title: "Enquire or register",
  description: "Ask about a course or register your interest at CAD Desk Guwahati, Noonmati. Students and parents can fill in this form.",
  alternates: { canonical: "/enquiry" },
}

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"
const STEPS = [
  "Send this form. It takes about two minutes.",
  "Our team contacts you to talk about batch timings, fees and seats.",
  "Your seat is confirmed at our Noonmati centre.",
]

export default async function EnquiryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const courses = await getPublicCourses()
  const groups = groupByCategory(courses)

  // /enquiry?type=register&course=<slug> opens with the course already ticked
  const slugs = courseSlugs(courses)
  const wanted = [sp.course].flat().filter((s): s is string => !!s)
  const initialCourses = courses.filter((c) => wanted.includes(slugs.get(c.id) ?? "")).map((c) => c.id).slice(0, 10)
  const [flags, referral] = await Promise.all([getFlags(), getReferral()])
  // /enquiry?ref=CDG-0042 from a student's Invite a friend link
  const initialRef = typeof sp.ref === "string" && /^CDG-?\d{1,6}$/i.test(sp.ref) ? sp.ref.toUpperCase() : ""
  const st = await currentStudent()
  const me = st && { name: st.name, phone: st.phone.slice(2), email: st.email ?? "", qualification: st.qualification ?? "" }
  const initialType =
    sp.type === "register" ? "register"
    : sp.type === "demo" && flags.demo_class ? "demo"
    : sp.type === "internship" && flags.internship ? "internship"
    : sp.type === "job" && flags.job_help ? "job"
    : "enquiry"
  const from = wanted[0] ? `/courses/${wanted[0]}` : typeof sp.from === "string" ? sp.from : ""

  const whatsappHref = `https://wa.me/${SITE_CONTACT_PHONE.replace("+", "")}`

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groups} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <div className="relative bg-paper-card">
        <FrameLines />
        <FrameStrips />
        <section className="relative px-5 pb-24 pt-10 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
          <h1 className={`${DISPLAY} text-[clamp(44px,6.5vw,104px)] leading-[0.94] text-ink`}>
            Enquire or register<span className="text-brand">.</span>
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-8 text-ink-2">
            For students and parents. Tell us which course you are interested in and we will get back to you with batch timings, fees and seats.
          </p>

          <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,4fr)] lg:gap-12">
            <EnquiryForm
              groups={groups.map((g) => ({ category: g.category, courses: g.courses.map((c) => ({ id: c.id, title: c.title })) }))}
              initialType={initialType}
              demoEnabled={flags.demo_class}
              internshipEnabled={flags.internship}
              jobEnabled={flags.job_help}
              from={from}
              me={me}
              referralPercent={referral.friend}
              referralOn={referral.on && !me} // a logged-in student is not a new number, so a code can't apply
              initialRef={initialRef}
              initialCourses={initialCourses}
              phoneDisplay={SITE_CONTACT_PHONE_DISPLAY}
              whatsappHref={whatsappHref}
            />

            <aside className="lg:sticky lg:top-[calc(var(--site-header)+1rem)] lg:self-start">
              <div className="rounded-2xl border border-line bg-paper-raised p-6 lg:p-8">
                <h2 className="text-lg font-semibold text-ink">What happens next</h2>
                <ol className="mt-5 space-y-4">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex gap-3 text-sm leading-6 text-ink-2">
                      <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-medium text-brand-deep">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
                <div className="mt-6 border-t border-line pt-5 text-sm leading-6 text-ink-2">
                  <p>Prefer to talk? Call <a href={`tel:${SITE_CONTACT_PHONE}`} className="font-medium text-ink underline underline-offset-2">{SITE_CONTACT_PHONE_DISPLAY}</a>, or <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline underline-offset-2">message us on WhatsApp</a>.</p>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </div>
  )
}
