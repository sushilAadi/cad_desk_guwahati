"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BellRing,
  Box,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  PieChart,
  History,
  Settings,
  UserCheck,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Users },
  { href: "/admin/students", label: "Students", icon: UserCheck },
  { href: "/admin/reminders", label: "Reminders", icon: BellRing },
  { href: "/admin/old-leads", label: "Old leads", icon: History },
  { href: "/admin/sources", label: "Sources", icon: PieChart },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/universities", label: "Universities", icon: GraduationCap },
  { href: "/admin/projects", label: "Projects", icon: Box },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]

export function AppSidebar({ email, studentRequests = 0, reviewRequests = 0, feesDue = 0, dueCalls = 0 }: { email: string; studentRequests?: number; reviewRequests?: number; feesDue?: number; dueCalls?: number }) {
  const pathname = usePathname()

  return (
    <aside className="bg-sidebar text-sidebar-foreground border-sidebar-border hidden w-64 shrink-0 flex-col border-r px-3 py-4 md:flex">
      <div className="flex items-center gap-2 px-2 pb-6">
        <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg text-sm font-bold">
          CD
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold">CAD Desk Guwahati</span>
          <span className="text-muted-foreground text-xs">Admin panel</span>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
              )}
            >
              <Icon className="size-4" />
              {item.label}
              {(() => {
                const n = item.href === "/admin/students" ? studentRequests : item.href === "/admin/reviews" ? reviewRequests : item.href === "/admin/reminders" ? feesDue : item.href === "/admin/leads" ? dueCalls : 0
                return n > 0 && (
                  <span title={item.href === "/admin/reminders" ? "Fees due now" : item.href === "/admin/leads" ? "Today's calls" : undefined} className={`${item.href === "/admin/reminders" || item.href === "/admin/leads" ? "bg-rose-600 text-white" : "bg-primary text-primary-foreground"} ml-auto rounded-full px-1.5 text-xs tabular-nums`} aria-label={`${n} waiting`}>
                    {n}
                  </span>
                )
              })()}
            </Link>
          )
        })}
      </nav>

      <div className="flex flex-col gap-2 px-2 pt-4">
        <span className="text-muted-foreground truncate text-xs" title={email}>
          {email}
        </span>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="text-muted-foreground hover:text-sidebar-accent-foreground flex items-center gap-2 text-sm font-medium"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </form>
        <span className="text-muted-foreground text-xs">
          Noonmati Centre &middot; WhatsApp AI Agent
        </span>
      </div>
    </aside>
  )
}
