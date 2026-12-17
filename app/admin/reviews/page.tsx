import { getSupabaseAdmin } from "@/lib/supabase/server"
import { ReviewList, type AdminReview } from "./review-list"

export const dynamic = "force-dynamic"

export default async function ReviewsPage() {
  const db = getSupabaseAdmin()
  const { data } = (await db?.from("reviews").select("*, students(phone)").order("updated_at", { ascending: false })) ?? {}
  // Who wrote it: phone and the course status we have for that phone, so you can check it is a real student.
  const phones = [...new Set((data ?? []).map((r) => (r.students as unknown as { phone: string } | null)?.phone).filter(Boolean))] as string[]
  const { data: leads } = phones.length ? ((await db?.from("enquiries").select("phone, status").in("phone", phones).in("status", ["Enrolled", "Completed"])) ?? {}) : { data: [] }
  const rows: AdminReview[] = (data ?? []).map((r) => {
    const phone = (r.students as unknown as { phone: string } | null)?.phone ?? null
    const st = (leads ?? []).filter((l) => l.phone === phone).map((l) => l.status as string)
    return { ...r, students: undefined, phone, studied: st.includes("Completed") ? "Completed" : st.includes("Enrolled") ? "Learning" : null } as AdminReview
  })
  return (
    <div className="flex flex-1 flex-col gap-4 p-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Reviews</h1>
        <p className="text-muted-foreground text-sm">Students write these from their profile, and new Google reviews come in once a day (marked with the Google logo). A review shows on the home page only after you approve it.</p>
      </div>
      <ReviewList rows={rows} />
    </div>
  )
}
