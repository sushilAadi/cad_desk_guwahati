import type { Metadata } from "next"
import Link from "next/link"
import { WhatsAppIcon } from "@/components/icons/whatsapp"
import { FrameLines, FrameStrips } from "@/components/home/frame-lines"
import { SiteFooter } from "@/components/home/site-footer"
import { SiteHeader } from "@/components/nav/site-header"
import { ProjectWall } from "@/components/projects/project-wall"
import { projectChat } from "@/lib/project-chat"
import { getFlags } from "@/lib/flags"
import { getProjects } from "@/lib/projects-server"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"

export const metadata: Metadata = {
  title: "Student projects",
  description: "3D models, drawings and walkthroughs by the students and team of CAD Desk Guwahati. We also take on projects for clients.",
  alternates: { canonical: "/projects" },
}
export const revalidate = 300

export default async function ProjectsPage() {
  const [courses, flags, projects] = await Promise.all([getPublicCourses(), getFlags(), getProjects()])
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <main className="relative bg-paper-card">
        <FrameLines />
        <FrameStrips />
        <section className="relative px-5 pb-20 pt-10 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
          <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h1 className="font-[family-name:var(--font-display)] text-[clamp(40px,6vw,96px)] uppercase leading-[0.94] tracking-[-0.01em] text-ink">
              Student projects.
              <span className="block text-brand">Yours could be next.</span>
            </h1>
            <div className="max-w-[340px]">
              <p className="text-sm leading-6 text-ink-2">Work by the students and team of CAD Desk Guwahati. Learn to make projects like these, or give us yours to make.</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/enquiry" className="inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand/90">Learn to make this</Link>
                <a href={projectChat} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-paper-raised">
                  <WhatsAppIcon /> Give us a project
                </a>
              </div>
            </div>
          </div>
          <div>
            <ProjectWall projects={projects} />
          </div>
        </section>
      </main>
      <footer className="px-5 pt-8 md:px-[60px] lg:px-[100px] [&>*]:mx-auto [&>*]:max-w-[1440px]">
        <SiteFooter />
      </footer>
    </div>
  )
}
