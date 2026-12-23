import Link from "next/link"
import { ArrowRight, DatabaseZap } from "lucide-react"

import { LeadStatusChart } from "@/components/charts/lead-status-chart"
import { LeadsByCategoryChart } from "@/components/charts/leads-by-category-chart"
import { LeadsOverTimeChart } from "@/components/charts/leads-over-time-chart"
import { RecentLeadsTable } from "@/components/admin/recent-leads-table"
import { StatCard } from "@/components/admin/stat-card"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getAdminDashboardData } from "@/lib/queries"
import { getFeeSummary } from "@/lib/leads"
import { signupCounts } from "@/lib/student"

// Reads live data from Supabase on every request — this page should never
// be statically prerendered, since the numbers change as leads come in.
export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  const {
    usingSampleData,
    totalCourses,
    leadsByCategory,
    leadsOverTime,
    leadStatusBreakdown,
    recentLeads,
    stats,
  } = await getAdminDashboardData()
  const [fees, signups] = await Promise.all([getFeeSummary(), signupCounts()])

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-medium tracking-tight">Dashboard</h1>
          {usingSampleData ? (
            <Badge variant="warning" className="gap-1">
              <DatabaseZap className="size-3" />
              Couldn&apos;t load live data, numbers show 0
            </Badge>
          ) : null}
        </div>
        <p className="text-muted-foreground text-sm">Enquiries from the website and WhatsApp across {totalCourses} courses, and fees still to collect</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
        <StatCard label="Enquiries" value={stats.totalLeads30d.toLocaleString("en-IN")} hint="last 30 days" />
        <StatCard label="Today" value={stats.todayLeads.toString()} hint="new enquiries" />
        <StatCard label="Call back requests" value={stats.callbackRequests30d.toString()} hint="last 30 days" />
        <StatCard label="Enrolled" value={`${stats.conversionRate}%`} hint="of leads, last 30 days" />

        <Link
          href="/admin/reminders"
          className="bg-card hover:bg-muted/40 col-span-2 flex flex-col justify-between gap-3 rounded-xl border p-5 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Pending fees</span>
            {fees.dueNow ? (
              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-900/40 dark:text-rose-100">{fees.dueNow} due now</span>
            ) : (
              <span className="text-muted-foreground text-xs">Nothing due today</span>
            )}
          </div>
          <div className="flex items-end justify-between gap-4">
            <span className="text-3xl font-medium tracking-tight tabular-nums text-rose-600">₹{fees.total.toLocaleString("en-IN")}</span>
            <span className="text-muted-foreground text-sm tabular-nums">
              {fees.students} {fees.students === 1 ? "student" : "students"}
            </span>
          </div>
          <dl className="grid grid-cols-3 overflow-hidden rounded-lg border text-sm tabular-nums">
            {([["Total fee", fees.fee, ""], ["Paid", fees.paid, "text-emerald-700 dark:text-emerald-400"], ["Pending", fees.total, "text-rose-600"]] as const).map(([label, n, tone], i) => (
              <div key={label} className={`px-3 py-2 ${i ? "border-l" : ""}`}>
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className={`font-semibold ${tone}`}>₹{n.toLocaleString("en-IN")}</dd>
              </div>
            ))}
          </dl>
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            Open reminders <ArrowRight className="size-3" />
          </span>
        </Link>

        <Link
          href="/admin/students"
          className="bg-card hover:bg-muted/40 col-span-2 flex flex-col justify-between gap-3 rounded-xl border p-5 transition-colors"
        >
          <span className="text-muted-foreground text-sm">Student sign-ups on WhatsApp</span>
          <dl className="grid grid-cols-3 overflow-hidden rounded-lg border tabular-nums">
            {([["Registered", signups.started], ["Account made", signups.accounts], ["PIN set", signups.pinSet]] as const).map(([label, n], i) => (
              <div key={label} className={`px-3 py-2 ${i ? "border-l" : ""}`}>
                <dt className="text-muted-foreground text-xs">{label}</dt>
                <dd className="text-3xl font-medium tracking-tight">{n}</dd>
              </div>
            ))}
          </dl>
          <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
            {signups.accounts - signups.pinSet} still to set a PIN. Open students <ArrowRight className="size-3" />
          </span>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Enquiries over time</CardTitle>
            <CardDescription>
              Daily WhatsApp leads vs. callback requests, last 14 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LeadsOverTimeChart data={leadsOverTime} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead status</CardTitle>
            <CardDescription>Funnel breakdown, last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadStatusChart data={leadStatusBreakdown} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader>
            <CardTitle>Enquiries by category</CardTitle>
            <CardDescription>Last 30 days, across the course catalog</CardDescription>
          </CardHeader>
          <CardContent>
            <LeadsByCategoryChart data={leadsByCategory} />
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Recent leads</CardTitle>
            <CardDescription>
              Latest student enquiries captured from WhatsApp
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentLeadsTable leads={recentLeads} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
