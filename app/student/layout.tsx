import type { Metadata } from "next"
import { SiteHeader } from "@/components/nav/site-header"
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
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} />
      <main>{children}</main>
    </div>
  )
}
