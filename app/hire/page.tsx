import type { Metadata } from "next"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { SiteHeader } from "@/components/nav/site-header"
import { SiteFooter } from "@/components/home/site-footer"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"
import { getFlags } from "@/lib/flags"
import { searchHire } from "@/lib/hire"
import { SITE_CONTACT_PHONE } from "@/lib/site"
import { HangingCards } from "./cards"

export const metadata: Metadata = {
  title: "Hire our students",
  description: "Trained CAD Desk Guwahati students ready for jobs and internships. See their course and skills and contact us to hire.",
  alternates: { canonical: "/hire" },
}
export const revalidate = 300

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"

export default async function HirePage() {
  const [courses, flags, first] = await Promise.all([getPublicCourses(), getFlags(), searchHire("", 0)])
  const wa = SITE_CONTACT_PHONE.replace("+", "")
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <main className="relative bg-paper-card">
        <FrameLines />
        <FrameStrips />
        <section className="relative px-5 pb-20 pt-10 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row">
            <h1 className={`${DISPLAY} text-[clamp(40px,6vw,96px)] leading-[0.94] text-ink`}>
              Meet the students
              <span className="block text-brand">ready to work.</span>
            </h1>
            <div className="max-w-[300px] md:pt-3">
              <p className="text-sm leading-6 text-ink-2">Trained at CAD Desk Guwahati on real projects. Pick a student and we will set up the interview.</p>
              <p className="mt-4 flex items-center gap-2 text-xs uppercase tracking-wide text-ink-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" /> {first.total} {first.total === 1 ? "student" : "students"} ready to hire
              </p>
            </div>
          </div>

          <HangingCards initial={first} wa={wa} />

          <div className="mt-10 flex justify-between text-xs uppercase tracking-wide text-ink-3">
            <span>Trained here. Ready for your team.</span>
            <span className="hidden sm:inline">Tap a card to flip</span>
          </div>
        </section>
      </main>
      <footer className="px-5 pt-8 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
        <SiteFooter />
      </footer>
    </div>
  )
}
