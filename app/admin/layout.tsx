import type { Metadata } from "next"

import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/admin/app-sidebar"
import { getSupabaseAuth, isAdminEmail } from "@/lib/supabase/auth"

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
  if (!isAdminEmail(user?.email)) redirect("/login")

  return (
    <div className="bg-background flex min-h-screen font-sans">
      <AppSidebar email={user!.email!} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
