import type { Metadata } from "next"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { SiteHeader } from "@/components/nav/site-header"
import { SiteFooter } from "@/components/home/site-footer"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"
import { getFlags } from "@/lib/flags"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { studentId, studentPhoto } from "@/lib/student"
import { SITE_CONTACT_PHONE } from "@/lib/site"
import { HangingCards, type HireCard } from "./cards"

export const metadata: Metadata = {
  title: "Hire our students",
  description: "Trained CAD Desk Guwahati students ready for jobs and internships. See their course and skills and contact us to hire.",
  alternates: { canonical: "/hire" },
}
export const revalidate = 300

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"

/** Only students admin approved for job referrals. Public: first name + last initial, course, skills. Never phone or email. */
async function hireCards(): Promise<HireCard[]> {
  const db = getSupabaseAdmin()
  if (!db) return []
  const { data } = await db
    .from("students")
    .select("id, code, name, course, skills")
    .eq("job", "yes")
    .neq("status", "blocked")
    .order("updated_at", { ascending: false })
    .limit(12)
  return Promise.all(
    (data ?? []).map(async (s) => {
      const [first, ...rest] = s.name.trim().split(/\s+/)
      const last = rest.at(-1)
      const cap = (w: string) => w[0]!.toUpperCase() + w.slice(1).toLowerCase()
      return {
        id: studentId(s.code),
        name: first ? `${cap(first)}${last ? ` ${last[0]!.toUpperCase()}.` : ""}` : "Student",
        course: s.course,
        skills: (s.skills ?? "").split(/[,\n]/).map((x: string) => x.trim()).filter(Boolean).slice(0, 8),
        photo: await studentPhoto(s.id),
      }
    }),
  )
}

export default async function HirePage() {
  const [courses, flags, cards] = await Promise.all([getPublicCourses(), getFlags(), hireCards()])
  const wa = SITE_CONTACT_PHONE.replace("+", "")
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} />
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
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" /> {cards.length} {cards.length === 1 ? "student" : "students"} ready to hire
              </p>
            </div>
          </div>

          {cards.length ? (
            <HangingCards cards={cards} wa={wa} />
          ) : (
            <p className="mt-16 text-ink-2">No students on the list right now. Call us on +91 86382 70013 and we will match a student to your job.</p>
          )}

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
