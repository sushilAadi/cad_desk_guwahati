import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { SiteHeader } from "@/components/nav/site-header"
import { ProjectView } from "@/components/projects/project-view"
import { getFlags } from "@/lib/flags"
import { shotSrc } from "@/lib/projects"
import { findProject, getProjects } from "@/lib/projects-server"
import { getPublicCourses, groupByCategory } from "@/lib/public-courses"

export const revalidate = 300
export const generateStaticParams = async () => (await getProjects()).map((p) => ({ slug: p.slug }))

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await findProject((await params).slug)
  if (!p) return {}
  const s = p.shots[0]
  return {
    title: p.title,
    description: p.summary || undefined,
    alternates: { canonical: `/projects/${p.slug}` },
    openGraph: { title: p.title, description: p.summary || undefined, images: [{ url: shotSrc(p, s), width: s.w, height: s.h }] },
  }
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await findProject((await params).slug)
  if (!p) notFound()
  const [courses, flags] = await Promise.all([getPublicCourses(), getFlags()])
  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader groups={groupByCategory(courses)} totalCount={courses.length} demo={flags.demo_class} internship={flags.internship} job={flags.job_help} dark={flags.dark_default} frame={flags.frame_default} />
      <main className="bg-paper-card">
        <div className="border-b border-line px-5 py-3">
          <Link href="/projects" className="inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 transition-colors hover:text-ink">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} /> All projects
          </Link>
        </div>
        <div className="lg:h-[calc(100dvh-170px)] lg:min-h-[560px]">
          <ProjectView project={p} wide heading="h1" />
        </div>
      </main>
    </div>
  )
}
