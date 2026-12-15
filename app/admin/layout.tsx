import type { Metadata } from "next"

import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/admin/app-sidebar"
import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { countDueCalls, getFeeSummary } from "@/lib/leads"

export const metadata: Metadata = {
  title: "Admin | CAD Desk Guwahati",
  description: "Leads and enquiry analytics for the CAD Desk Guwahati WhatsApp AI agent.",
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await getSupabaseAuth()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!isAdmin(user)) redirect("/login")

  const { count } = (await getSupabaseAdmin()
    ?.from("students")
    .select("id", { count: "exact", head: true })
    .or("internship.in.(requested,done_requested),job.eq.requested")) ?? { count: 0 }

  const { count: reviewCount } = (await getSupabaseAdmin()?.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending")) ?? { count: 0 }

  const [fees, dueCalls] = await Promise.all([getFeeSummary(), countDueCalls()])

  return (
    <div className="bg-background flex min-h-screen font-[family-name:var(--font-matangi)] [&_h1:not([class*=--font-display])]:font-[family-name:var(--font-matangi)] [&_h2:not([class*=--font-display])]:font-[family-name:var(--font-matangi)] [&_h3:not([class*=--font-display])]:font-[family-name:var(--font-matangi)]">
      <AppSidebar email={user!.email!} studentRequests={count ?? 0} reviewRequests={reviewCount ?? 0} feesDue={fees.dueNow} dueCalls={dueCalls} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
