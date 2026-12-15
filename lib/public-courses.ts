import { cache } from "react"
import { unstable_cache } from "next/cache"
import "server-only"
import { getSupabaseAdmin } from "@/lib/supabase/server"

export interface PublicCourse {
  id: string
  title: string
  caption: string | null
  category: string
  duration: string | null
  certification: boolean
  image: string | null
  lessons: string | null
}

// Used only if Supabase isn't reachable/configured, so the homepage still
// renders something reasonable instead of an empty section.
const FALLBACK_CATEGORIES = [
  "Civil / Architecture",
  "Mechanical",
  "CS/IT",
  "Electrical",
  "Creative Arts",
]

// Images that still point at caddeskindia.com are not ours to show, so they are dropped and the course falls back
// to the generated cover.
const ownImage = (u: string | null | undefined) => (u && !/caddeskindia\.com/i.test(u) ? u : null)

// Every part of the site (pages, WhatsApp bot, AI answers, dashboard) reads courses_v2.
// Courses rarely change, so the list and each course's details are kept in Next's data cache for a day and shared by
// every visitor and every WhatsApp message. Admin > Settings > "Refresh course list" clears it straight away.
export const COURSES_TAG = "courses"
const DAY = 86400

// Throws on a database error so a failure is never cached; callers get [] / null instead.
const loadCourses = unstable_cache(
  async (): Promise<PublicCourse[]> => {
    const supabase = getSupabaseAdmin()
    if (!supabase) return []
    const { data, error } = await supabase
      .from("courses_v2")
      .select("id, title, caption, category, duration, certification, image, lessons")
      .order("category", { ascending: true })
      .order("title", { ascending: true })
    if (error) throw error
    return (data as PublicCourse[]).map((c) => ({ ...c, image: ownImage(c.image) }))
  },
  ["courses-v2-list"],
  { tags: [COURSES_TAG], revalidate: DAY }
)

/** All courses, from the shared cache. React cache() also dedupes calls within one request. */
export const getPublicCourses = cache(async (): Promise<PublicCourse[]> => {
  try {
    return await loadCourses()
  } catch (e) {
    console.error("[public-courses] fetch failed:", e)
    return []
  }
})

export function groupByCategory(
  courses: PublicCourse[]
): { category: string; courses: PublicCourse[] }[] {
  const categories =
    courses.length > 0
      ? Array.from(new Set(courses.map((c) => c.category)))
      : FALLBACK_CATEGORIES

  return categories.map((category) => ({
    category,
    courses: courses.filter((c) => c.category === category),
  }))
}

export interface CourseDetail {
  description: string | null
  banner: string | null
  students: string | null
  difficulty: string[]
  languages: string[]
  prerequisites: string | null
  assignment: string | null
  toc: { title: string; detail: string[] }[]
  materials: string[]
  resources: string[]
}

// the extra columns are JSON stored as text; a bad value must not break the page
function json<T>(v: unknown, fallback: T): T {
  if (v && typeof v === "object") return v as T // jsonb columns arrive already parsed
  if (typeof v !== "string" || !v.trim()) return fallback
  try {
    return JSON.parse(v) as T
  } catch {
    return fallback
  }
}
const names = (v: unknown) =>
  json<unknown[]>(v, []).map((x) => (typeof x === "string" ? x : ((x as { label?: string })?.label ?? ""))).filter(Boolean)

const loadCourseRow = unstable_cache(
  async (id: string): Promise<Record<string, unknown> | null> => {
    const supabase = getSupabaseAdmin()
    if (!supabase) return null
    const { data, error } = await supabase
      .from("courses_v2")
      .select("description, banner, students, difficulty, languages, prerequisites, assignment, table_of_contents, materials, additional_resources")
      .eq("id", id)
      .maybeSingle()
    if (error) throw error
    return data
  },
  ["courses-v2-detail"],
  { tags: [COURSES_TAG], revalidate: DAY }
)

/** Everything for one course page, from the shared cache. Price is deliberately not selected. */
export async function getCourseDetail(id: string): Promise<CourseDetail | null> {
  let data: Record<string, unknown> | null = null
  try {
    data = await loadCourseRow(id)
  } catch (e) {
    console.error("[public-courses] detail fetch failed:", e)
  }
  if (!data) return null
  const d = data as Record<string, unknown>
  const s = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null)
  return {
    description: s(d.description),
    banner: ownImage(s(d.banner)),
    students: s(d.students),
    difficulty: names(d.difficulty),
    languages: names(d.languages),
    prerequisites: s(d.prerequisites),
    assignment: s(d.assignment),
    toc: json<{ title?: string; detail?: string[] }[]>(d.table_of_contents, []).map((m) => ({
      title: m.title ?? "",
      detail: m.detail ?? [],
    })),
    materials: names(d.materials),
    resources: names(d.additional_resources),
  }
}
