import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"

export type Review = { id: string; name: string; course: string | null; rating: number; body: string }
export type MyReview = Review & { status: "pending" | "approved" | "hidden" }

/** Only approved reviews, newest first. Missing table or no database = nothing to show (never breaks the home page). */
export async function approvedReviews(limit = 6): Promise<Review[]> {
  const { data } = (await getSupabaseAdmin()?.from("reviews").select("id, name, course, rating, body").eq("status", "approved").order("updated_at", { ascending: false }).limit(limit)) ?? {}
  if (data?.length || process.env.NODE_ENV === "production") return data ?? []
  // dev only: sample cards so the section can be seen before real reviews exist. Never used on the live site.
  return [
    { id: "d1", name: "Aarav D.", course: "AutoCAD for Civil", rating: 5, body: "The trainers sit with you until a drawing is right. I got my first site-engineer interview two weeks after finishing." },
    { id: "d2", name: "Priya B.", course: "Revit Architecture", rating: 5, body: "Small batch, real projects. The internship helped me build a portfolio I was proud to show." },
    { id: "d3", name: "Rohan K.", course: "SolidWorks", rating: 4, body: "Clear teaching and flexible timings. The job referral call came faster than I expected." },
  ]
}

export async function myReview(studentId: string): Promise<MyReview | null> {
  const { data } = (await getSupabaseAdmin()?.from("reviews").select("id, name, course, rating, body, status").eq("student_id", studentId).maybeSingle()) ?? {}
  return (data as MyReview | null) ?? null
}
