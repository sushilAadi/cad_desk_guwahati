import { getSupabaseAdmin } from "@/lib/supabase/server"
import { ReviewList, type AdminReview } from "./review-list"

export const dynamic = "force-dynamic"

export default async function ReviewsPage() {
  const { data } = (await getSupabaseAdmin()?.from("reviews").select("id, name, course, rating, body, status, updated_at").order("updated_at", { ascending: false })) ?? {}
  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Reviews</h1>
        <p className="text-muted-foreground text-sm">Students write these from their profile. A review shows on the home page only after you approve it.</p>
      </div>
      <ReviewList rows={(data ?? []) as AdminReview[]} />
    </div>
  )
}
