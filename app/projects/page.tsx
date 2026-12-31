import type { Metadata } from "next"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { SiteFooter } from "@/components/home/site-footer"
import { SiteHeader } from "@/components/nav/site-header"
import { ProjectWall } from "@/components/projects/project-wall"
import { getFlags } from "@/lib/flags"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"

export const metadata: Metadata = {
  title: "Projects",
  description: "3D models, drawings and walkthroughs from CAD Desk Guwahati. Open a project to see its details or walk through it in 3D.",
  alternates: { canonical: "/projects" },
}
export const revalidate = 300

export default async function ProjectsPage() {
  const [courses, flags] = await Promise.all([getPublicCourses(), getFlags()])
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <main className="relative bg-paper-card">
        <FrameLines />
        <FrameStrips />
        <section className="relative px-5 pb-20 pt-10 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h1 className="font-[family-name:var(--font-display)] text-[clamp(40px,6vw,96px)] uppercase leading-[0.94] tracking-[-0.01em] text-ink">
              Our projects<span className="text-brand">.</span>
            </h1>
            <p className="max-w-[320px] text-sm leading-6 text-ink-2">Pick a picture to see the project, its details and, where there is one, a live 3D walkthrough.</p>
          </div>
          <div>
            <ProjectWall />
          </div>
        </section>
      </main>
      <footer className="px-5 pt-8 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
        <SiteFooter />
      </footer>
    </div>
  )
}
