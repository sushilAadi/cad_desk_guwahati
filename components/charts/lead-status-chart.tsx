"use client"

import { Cell, Pie, PieChart } from "recharts"

import { ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import type { StatusCount } from "@/lib/types"

// Keys have no spaces: a CSS variable like --color-No Answer is invalid and the slice came out black.
// One colour per status, same meaning as the colours on the Leads page.
const key = (status: string) => status.replace(/\s+/g, "")
const chartConfig = {
  count: { label: "Leads" },
  New: { label: "Pending", color: "#f59e0b" },
  NoAnswer: { label: "No answer", color: "#f97316" },
  CallBack: { label: "Call back later", color: "#eab308" },
  Contacted: { label: "Contacted", color: "#0ea5e9" },
  CounselingScheduled: { label: "Counselling scheduled", color: "#8b5cf6" },
  Enrolled: { label: "Enrolled", color: "#10b981" },
  Completed: { label: "Completed", color: "#14b8a6" },
  Lost: { label: "Not interested", color: "#ef4444" },
  WrongNumber: { label: "Wrong number", color: "#71717a" },
} satisfies ChartConfig

const entry = (name: string) => chartConfig[name as keyof typeof chartConfig] as { label: string; color?: string } | undefined
const colorOf = (name: string) => entry(name)?.color ?? "#a1a1aa"
const labelOf = (name: string) => entry(name)?.label ?? name

export function LeadStatusChart({ data }: { data: StatusCount[] }) {
  const chartData = data
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((d) => ({ name: key(d.status), value: d.count, fill: `var(--color-${key(d.status)})` }))
  const total = chartData.reduce((t, d) => t + d.value, 0)

  if (!total) return <p className="text-muted-foreground py-16 text-center text-sm">No leads in the last 30 days</p>

  return (
    <div className="flex flex-col gap-5">
      <div className="relative mx-auto size-[200px]">
      <ChartContainer config={chartConfig} className="aspect-square size-full">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
          <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={64} outerRadius={92} paddingAngle={2} strokeWidth={2}>
            {chartData.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} stroke="var(--background)" />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
        {/* the total sits in the hole of the donut */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-medium tabular-nums">{total}</span>
          <span className="text-muted-foreground text-xs">leads</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2 text-sm">
        {chartData.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="size-2 shrink-0 rounded-full" style={{ background: colorOf(d.name) }} />
            <span className="flex-1">{labelOf(d.name)}</span>
            <span className="text-muted-foreground tabular-nums">{d.value}</span>
            <span className="text-muted-foreground w-10 text-right text-xs tabular-nums">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
