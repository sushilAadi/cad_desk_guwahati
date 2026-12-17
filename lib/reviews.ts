import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"

export type Review = { id: string; name: string; course: string | null; rating: number; body: string; source?: "student" | "google"; author_url?: string | null }
export type MyReview = Review & { status: "pending" | "approved" | "hidden" }

/** Only approved reviews, newest first. Missing table or no database = nothing to show (never breaks the home page). */
export async function approvedReviews(limit = 6): Promise<Review[]> {
  const { data } = (await getSupabaseAdmin()?.from("reviews").select("*").eq("status", "approved").order("updated_at", { ascending: false }).limit(limit)) ?? {}
  return (data ?? []).map(({ id, name, course, rating, body, source, author_url }) => ({ id, name, course, rating, body, source, author_url }))
}

export async function myReview(studentId: string): Promise<MyReview | null> {
  const { data } = (await getSupabaseAdmin()?.from("reviews").select("id, name, course, rating, body, status").eq("student_id", studentId).maybeSingle()) ?? {}
  return (data as MyReview | null) ?? null
}
