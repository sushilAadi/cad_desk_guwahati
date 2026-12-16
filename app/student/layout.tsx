import type { Metadata } from "next"
import { SiteHeader } from "@/components/nav/site-header"
import { SiteFooter } from "@/components/home/site-footer"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { getFlags } from "@/lib/flags"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"

export const metadata: Metadata = {
  title: "Student login",
  robots: { index: false },
}

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const [courses, flags] = await Promise.all([getPublicCourses(), getFlags()])
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <main className="relative bg-paper-card">
        <FrameLines />
        <FrameStrips />
        <div className="relative">{children}</div>
      </main>
      <footer className="px-5 pt-8 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
        <SiteFooter />
      </footer>
    </div>
  )
}
