import { BookOpen, BriefcaseBusiness, X, ArrowUpRight, LogOut, CheckCircle2, Clock, Gift, GraduationCap, Laptop, Wrench } from "lucide-react"
import { WhatsAppIcon } from "@/components/icons/whatsapp"
import { getReferral } from "@/lib/flags"
import { referralCode } from "@/lib/referral"
import { SITE_URL } from "@/lib/site"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import Image from "next/image"

import { currentStudent, myCourses, studentId, studentPhoto } from "@/lib/student"
import { getPublicCourses } from "@/lib/public-courses"
import { courseSlugs } from "@/lib/course-slug"
import Link from "next/link"
import { FrostedFolderLookbook } from "@/components/ui/frosted-folder-lookbook"
import { webp } from "@/lib/webp"
import { ask, logout, removeSkill } from "./actions"
import { myReview } from "@/lib/reviews"
import { personDeleteDate } from "@/lib/cleanup"
import { BadgeRefresh, CancelCourse, DeleteAccount, DetailsForm, JobJoin, LeaveJob, LoginPanel, PhotoCard, ReviewForm, SkillAdder } from "./forms"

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

function Status({ waiting, children }: { waiting?: boolean; children: React.ReactNode }) {
  const Icon = waiting ? Clock : CheckCircle2
  return (
    <p className="flex items-center gap-2 text-sm text-ink-2">
      <Icon className={`h-4 w-4 ${waiting ? "text-ink-3" : "text-[#16a34a]"}`} strokeWidth={1.75} /> {children}
    </p>
  )
}

/** Internship / job referral card: icon tile, title, action, and a picture on the right. */
function ProgressCard({ icon: Icon, title, sub, img, hot, children }: { icon: typeof Clock; title: string; sub: string; img: string; hot?: boolean; children: React.ReactNode }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 ${hot ? "border-[#25d366]/40 bg-gradient-to-br from-[#25d366]/15 to-paper-card" : "border-line bg-paper-card"}`}>
      <Image src={img} alt="" width={112} height={112} className="pointer-events-none absolute -right-2 top-1/2 hidden size-28 -translate-y-1/2 object-contain sm:block" />
      <div className="relative flex gap-4 sm:pr-24">
        <span className={`grid size-12 shrink-0 place-items-center rounded-xl border ${hot ? "border-[#25d366]/30 bg-[#25d366]/10 text-[#25d366]" : "border-line bg-paper text-ink"}`}>
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1 border-l border-line pl-4">
          <h3 className="text-xl font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-sm text-ink-3">{sub}</p>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </div>
  )
}

/** One card in the right column, like the "Experiments" cards. */
function Card({ title, sub, tint, children }: { title: string; sub: string; tint?: string; children: React.ReactNode }) {
  return (
    <div className={`rounded-2xl border p-5 ${tint ?? "border-line bg-paper-card"}`}>
      <h3 className="text-xl font-semibold text-ink">{title}</h3>
      <p className="mt-0.5 text-sm text-ink-3">{sub}</p>
      <div className="mt-4">{children}</div>
    </div>
  )
}

const STATUS_TEXT = { Enrolled: "Learning", Completed: "Completed", Requested: "Requested" } as const
const PILL = { Enrolled: "bg-[#16a34a] text-white", Completed: "bg-[#2563eb] text-white", Requested: "border border-line" } as const

export default async function StudentPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const catalogueP = getPublicCourses() // starts now, runs while we check who is logged in
  const me = await currentStudent()

  if (!me) {
    return (
      <div className="px-5 py-10 md:px-[60px] lg:px-[100px]">
        <div className="mx-auto max-w-[1440px]"><div className="mx-auto max-w-[560px]">
        {(await searchParams).deleted === "1" && (
          <p role="status" className="mb-4 rounded-xl border border-line bg-paper-card p-4 text-sm text-ink-2">Your account is deleted. Thank you for learning with CAD Desk.</p>
        )}
        <h1 className="sr-only">Student login</h1>
        <LoginPanel />
        <p className="mt-4 text-sm text-ink-3">For CAD Desk students: keep your details up to date and follow your internship and job referrals.</p>
        </div></div>
      </div>
    )
  }

  const [photo, courses, catalogue, review, deleteOn, referral, referred] = await Promise.all([
    studentPhoto(me.id),
    myCourses(me.phone),
    catalogueP,
    myReview(me.id),
    personDeleteDate(me.phone).catch(() => null),
    getReferral(),
    getSupabaseAdmin()?.from("enquiries").select("phone, status, reward_given_at").eq("referred_by", me.id).limit(500),
  ])
  const friends = new Set((referred?.data ?? []).map((r) => r.phone)).size
  const friendsJoined = new Set((referred?.data ?? []).filter((r) => r.status === "Enrolled" || r.status === "Completed").map((r) => r.phone)).size
  const rewardsGiven = (referred?.data ?? []).filter((r) => r.reward_given_at).length
  // only students who joined a course can refer (the enquiry form checks this too)
  const canRefer = referral.on && courses.some((c) => c.status === "Enrolled" || c.status === "Completed")
  const inviteLink = `${SITE_URL}/enquiry?ref=${referralCode(me.code)}`
  const inviteText = `I'm learning at CAD Desk Guwahati, Noonmati. Use my code ${referralCode(me.code)} ${referral.friend ? `and get ${referral.friend}% off your course fee` : "when you enquire"}: ${inviteLink}`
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
      code: STATUS_TEXT[c.status],
      detail: [info?.category, info?.duration ? `${info.duration} days` : null, info?.certification ? "Certificate" : null].filter(Boolean).join(" · "),
    }
  })
  const enrolled = courses.filter((c) => c.status === "Enrolled").map((c) => c.name)
  const completed = courses.filter((c) => c.status === "Completed").map((c) => c.name)
  const aboutVerb = enrolled.length ? "learning" : completed.length ? "completed" : "requested"
  const aboutCourses = enrolled.length ? enrolled : completed.length ? completed : courses.map((c) => c.name)
  const w = me.name.trim().split(/\s+/)[0]!
  const first = w[0]!.toUpperCase() + w.slice(1).toLowerCase()
  const skills = (me.skills ?? "").split(/[,\n]/).map((s) => s.trim()).filter(Boolean)

  return (
    <div className="px-5 md:px-[60px] lg:px-[100px]"><div className="mx-auto max-w-[1440px] border-x border-line">
      <BadgeRefresh />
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
              <button aria-label="Log out" title="Log out" className="grid h-9 w-9 place-items-center rounded-lg border border-brand/40 text-brand transition-colors hover:bg-brand hover:text-white">
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
              </button>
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
                    <span className={`text-ink underline decoration-2 underline-offset-4 ${aboutVerb === "learning" ? "decoration-[#16a34a]" : aboutVerb === "completed" ? "decoration-[#2563eb]" : "decoration-ink-3"}`}>{c}</span>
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
          <div className="mt-8">
            <Card title="Your review" sub="Shown on our website after we approve it">
              {review || courses.some((c) => c.status !== "Requested") ? (
                <ReviewForm mine={review ? { rating: review.rating, body: review.body, status: review.status } : null} />
              ) : (
                <p className="text-sm text-ink-3">You can write a review once you have joined a course with us.</p>
              )}
            </Card>
          </div>
          {canRefer && (
            <div className="mt-4">
              <Card title="Invite a friend" sub={[referral.friend && `Your friend gets ${referral.friend}% off their course fee.`, referral.reward && `You get ${referral.reward}% of their fee when they join.`].filter(Boolean).join(" ")}>
                <p className="flex flex-wrap items-center gap-2 text-sm text-ink-2">
                  <Gift className="h-4 w-4 text-brand" strokeWidth={1.75} /> Your code
                  <span className="rounded-full border border-line bg-paper-raised px-3 py-1 font-mono text-sm font-medium text-ink">{referralCode(me.code)}</span>
                </p>
                <a href={`https://wa.me/?text=${encodeURIComponent(inviteText)}`} target="_blank" rel="noopener noreferrer" className={`${BTN} mt-4`}>
                  <WhatsAppIcon className="h-4 w-4" strokeWidth={1.75} /> Share on WhatsApp
                </a>
                <p className="mt-3 break-all text-xs text-ink-3">{inviteLink}</p>
                <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-ink-3">
                  <li>Only for friends who are new to CAD Desk.</li>
                  {referral.reward > 0 && <li>Your reward is ready once your friend has joined and paid at least half of the course fee. Collect it at the centre.</li>}
                  {referral.reward > 0 && referral.cap > 0 && <li>Rewards for up to {referral.cap} friends.</li>}
                </ul>
                {friends > 0 && (
                  <p className="mt-3 text-sm text-ink-2">
                    {friends} {friends === 1 ? "friend" : "friends"} enquired{friendsJoined ? `, ${friendsJoined} joined` : ""}{rewardsGiven ? `, ${rewardsGiven} ${rewardsGiven === 1 ? "reward" : "rewards"} given` : ""}.
                  </p>
                )}
              </Card>
            </div>
          )}
        </div>

        <div className={`${CELL} border-b md:border-r`}>
          <PhotoCard url={photo} card={{ id: studentId(me.code), name: me.name, course: me.course, skills, photo }} />
        </div>

        <div className={`${CELL} space-y-3 border-b bg-[radial-gradient(var(--color-line)_1px,transparent_1px)] [background-size:16px_16px]`}>
          <span className={LABEL}>
            <GraduationCap className="h-4 w-4 text-[#16a34a]" strokeWidth={1.75} /> My progress
          </span>

          <ProgressCard icon={Laptop} title="Internship" sub="Real projects while you learn" img="/images/progress-internship.webp">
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
          </ProgressCard>

          <ProgressCard icon={BriefcaseBusiness} hot title="Job referrals" sub="Companies ask us for trained students" img="/images/progress-job.webp">
            {(me.job === "none" || me.job === "no") && (
              <>
                {me.job === "no" && <p className="mb-2 text-sm text-ink-3">Not approved last time. Call +91 86382 70013.</p>}
                <JobJoin btn={BTN} card={{ id: studentId(me.code), name: me.name, course: me.course, skills, photo }} />
              </>
            )}
            {me.job === "requested" && (
              <>
                <Status waiting>Request sent. We will review it.</Status>
                <LeaveJob label="Cancel request" />
              </>
            )}
            {me.job === "yes" && (
              <>
                <Status>On our job referral list</Status>
                <LeaveJob label="Remove me from the list" />
              </>
            )}
          </ProgressCard>

        </div>
      </div>

      {deleteOn && (
        <div className={`${CELL} border-b`}>
          <p className="flex items-start gap-2 text-sm text-ink-2">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.75} />
            <span>
              Your course is completed. To protect your privacy, your account will be deleted on{" "}
              <strong className="font-medium text-ink">{deleteOn.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })}</strong>.
              {me.job === "yes" || me.job === "requested" ? " You are on job referrals, so your profile stays on our Hire page until then." : " Join job referrals to keep your profile on our Hire page for longer."}
            </span>
          </p>
        </div>
      )}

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
          <div className="mt-4 grid gap-6 lg:grid-cols-[720px_minmax(0,1fr)]">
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
            <div className="min-w-0 space-y-6 self-start">
              <ul className="min-w-0 divide-y divide-line rounded-2xl border border-line">
                {courses.map((c) => {
                  const info = byId.get(c.id)
                  const slug = slugs.get(c.id)
                  return (
                    <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0">
                        {slug ? (
                          <Link href={`/courses/${slug}`} className="block truncate text-sm font-medium text-ink hover:underline">{c.name}</Link>
                        ) : (
                          <span className="block truncate text-sm font-medium text-ink">{c.name}</span>
                        )}
                        <span className="mt-1 flex items-center gap-2 text-xs text-ink-3">
                          <span className={`rounded-full px-2 py-px font-medium ${PILL[c.status]}`}>
                            {STATUS_TEXT[c.status]}
                          </span>
                          {info?.duration ? `${info.duration} days` : null}
                        </span>
                      </div>
                      {c.status === "Requested" && <CancelCourse id={c.id} />}
                    </li>
                  )
                })}
              </ul>
            <div className="rounded-2xl border border-line p-5">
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
        <div className={`${CELL} border-t`}>
          <h2 className="text-base font-semibold text-ink">Delete my account</h2>
          <p className="mt-1 mb-4 text-sm text-ink-3">You can delete your account once you have no course in progress, no fee pending and no internship open.</p>
          <DeleteAccount />
        </div>
      </div>
    </div></div>
  )
}
