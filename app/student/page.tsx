import { BookOpen, X, ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock, GraduationCap, Wrench } from "lucide-react"

import { currentStudent, myCourses, studentId, studentPhoto } from "@/lib/student"
import { getPublicCourses } from "@/lib/public-courses"
import { courseSlugs } from "@/lib/course-slug"
import Link from "next/link"
import { FrostedFolderLookbook } from "@/components/ui/frosted-folder-lookbook"
import { webp } from "@/lib/webp"
import { ask, logout, removeSkill } from "./actions"
import { CancelCourse, DetailsForm, LoginPanel, PhotoCard, SkillAdder } from "./forms"

const TRACK_IMG: Record<string, string> = {
  "Civil / Architecture": "/images/categories/civil.webp",
  "CS/IT": "/images/categories/cs-it.webp",
  Mechanical: "/images/categories/mechanical.webp",
  "Creative Arts": "/images/categories/creative-arts.webp",
  Electrical: "/images/categories/electrical.webp",
}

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
      <div className="px-5 py-10 md:px-[60px] lg:px-[100px]">
        <div className="mx-auto max-w-[1440px]"><div className="max-w-[620px]">
        <h1 className="text-3xl font-semibold text-ink">Student login</h1>
        <p className="mt-2 mb-6 text-ink-2">For CAD Desk students: keep your details up to date and follow your internship and job referrals.</p>
        <LoginPanel />
        </div></div>
      </div>
    )
  }

  const [photo, courses, catalogue] = await Promise.all([studentPhoto(me.id), myCourses(me.phone), getPublicCourses()])
  const slugs = courseSlugs(catalogue)
  const byId = new Map(catalogue.map((c) => [c.id, c]))
  const imgCount = new Map<string, number>()
  for (const c of catalogue) if (c.image) imgCount.set(c.image, (imgCount.get(c.image) ?? 0) + 1)
  const sheets = courses.slice(0, 3).map((c) => {
    const info = byId.get(c.id)
    // same rule as the catalogue: only our own uploaded posters count; shared placeholders fall back to the track picture
    const own = info?.image && info.image.includes("/course-images/") && imgCount.get(info.image) === 1 ? info.image : null
    const img = own || TRACK_IMG[info?.category ?? ""] || "/images/categories/civil.webp"
    return {
      image: webp(img, 640),
      title: c.name,
      code: c.status,
      detail: [info?.category, info?.duration ? `${info.duration} days` : null, info?.certification ? "Certificate" : null].filter(Boolean).join(" · "),
    }
  })
  const enrolled = courses.filter((c) => c.status === "Enrolled").map((c) => c.name)
  const aboutVerb = enrolled.length ? "learning" : "requested"
  const aboutCourses = enrolled.length ? enrolled : courses.map((c) => c.name)
  const w = me.name.trim().split(/\s+/)[0]!
  const first = w[0]!.toUpperCase() + w.slice(1).toLowerCase()
  const skills = (me.skills ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean)

  return (
    <div className="px-5 md:px-[60px] lg:px-[100px]"><div className="mx-auto max-w-[1440px]">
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
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,280px)_minmax(0,1fr)]">
        <div className={`${CELL} border-b md:border-r`}>
          <h2 className="text-3xl font-semibold tracking-tight text-ink">About me</h2>
          <p className="mt-4 text-base leading-7 text-ink-2">
            I&apos;m {me.name}
            {aboutCourses.length ? (
              <>
                , {aboutVerb}{" "}
                {aboutCourses.slice(0, 4).map((c, i) => (
                  <span key={c}>
                    {i ? ", " : ""}
                    <span className={`text-ink underline decoration-2 underline-offset-4 ${aboutVerb === "learning" ? "decoration-[#16a34a]" : "decoration-ink-3"}`}>{c}</span>
                  </span>
                ))}
                {aboutCourses.length > 4 && (
                  <>
                    {" and "}
                    <span tabIndex={0} className="group relative cursor-default text-ink underline decoration-dotted decoration-2 underline-offset-4 outline-none">
                      {aboutCourses.length - 4} more
                      <span role="tooltip" className="invisible absolute bottom-full left-0 z-20 mb-2 w-max max-w-[260px] rounded-lg border border-line bg-paper-card px-3 py-2 text-sm leading-6 text-ink-2 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100">
                        {aboutCourses.slice(4).map((c) => <span key={c} className="block">{c}</span>)}
                      </span>
                    </span>
                  </>
                )}
              </>
            ) : null}{" "}
            at CAD Desk Guwahati.
          </p>
          {me.qualification && <p className="mt-3 text-base leading-7 text-ink-2">Qualification: {me.qualification}</p>}
          {me.email && <p className="mt-3 text-sm text-ink-3">{me.email}</p>}
          <a href="#details" className={`${BTN} mt-5`}>
            Edit details <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </a>
          <div className="mt-6 border-t border-line pt-5">
            <span className={LABEL}>
              <Wrench className="h-4 w-4 text-[#16a34a]" strokeWidth={1.75} /> Skills
            </span>
            {skills.length ? (
              <ul className="mt-3 flex flex-wrap gap-2">
                {skills.map((s) => (
                  <li key={s} className="flex items-center gap-1 rounded-full border border-line py-1 pl-3 pr-1 text-sm text-ink-2">
                    {s}
                    <form action={removeSkill.bind(null, s)}>
                      <button aria-label={`Remove ${s}`} className="grid h-5 w-5 place-items-center rounded-full text-ink-3 transition-colors hover:bg-brand hover:text-white">
                        <X className="h-3 w-3" strokeWidth={2} />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-3">Add the software you know. Companies look at this first.</p>
            )}
            <SkillAdder have={skills} />
          </div>
        </div>

        <div className={`${CELL} border-b md:border-r`}>
          <PhotoCard url={photo} initials={initials(me.name)} id={studentId(me.code)} />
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

      {/* My courses */}
      <div className={`${CELL} border-b`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className={LABEL}>
            <BookOpen className="h-4 w-4 text-[#16a34a]" strokeWidth={1.75} /> My courses
          </span>
          <Link href="/enquiry?type=register" className={BTN}>
            Register for a course <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
        {courses.length ? (
          <div className="mt-4 space-y-6">
            <FrostedFolderLookbook
              title="My courses"
              subtitle={me.name}
              line={studentId(me.code)}
              footer="CAD Desk Guwahati"
              sheets={sheets}
              background="transparent"
              height="clamp(440px, 52vw, 520px)"
              openLabel="Open my courses"
              closeLabel="Close"
              className="rounded-2xl border border-line"
            />
            <div className="min-w-0">
              <div className="overflow-hidden rounded-2xl border border-line">
                <table className="w-full text-sm">
                  <thead className="bg-paper-card text-left text-xs text-ink-3">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">Course</th>
                      <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Track</th>
                      <th className="px-4 py-2.5 font-medium">Status</th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {courses.slice(0, 3).map((c) => {
                      const info = byId.get(c.id)
                      const slug = slugs.get(c.id)
                      return (
                        <tr key={c.id} className="border-t border-line">
                          <td className="px-4 py-3">
                            {slug ? <Link href={`/courses/${slug}`} className="font-medium text-ink hover:underline">{c.name}</Link> : <span className="font-medium text-ink">{c.name}</span>}
                            {info?.duration && <span className="block text-xs text-ink-3">{info.duration} days</span>}
                          </td>
                          <td className="hidden px-4 py-3 text-ink-2 sm:table-cell">{info?.category ?? ""}</td>
                          <td className="px-4 py-3">
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c.status === "Enrolled" ? "bg-[#16a34a] text-white" : "border border-line text-ink-3"}`}>
                              {c.status === "Enrolled" ? "Learning" : "Requested"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">{c.status === "Requested" && <CancelCourse id={c.id} />}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {courses.length > 3 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-ink-3">{courses.length - 3} more</p>
                  <ul className="mt-2 divide-y divide-line">
                    {courses.slice(3).map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="min-w-0 truncate text-ink">
                          {c.name}
                          <span className={`ml-2 text-xs ${c.status === "Enrolled" ? "text-[#16a34a]" : "text-ink-3"}`}>{c.status === "Enrolled" ? "Learning" : "Requested"}</span>
                        </span>
                        {c.status === "Requested" && <CancelCourse id={c.id} />}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-ink-3">No courses yet. Register for a course and it will show here.</p>
        )}
      </div>

      {/* Row 3: details form */}
      <div>
        <div id="details" className={`${CELL} scroll-mt-24`}>
          <h2 className="mb-5 text-xl font-semibold text-ink">My details</h2>
          <DetailsForm key={me.skills ?? ""} s={me} />
        </div>
      </div>
    </div></div>
  )
}
