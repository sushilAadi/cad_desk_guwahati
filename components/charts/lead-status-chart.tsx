"use client"

import { Cell, Pie, PieChart } from "recharts"

import {
  ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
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

export function LeadStatusChart({ data }: { data: StatusCount[] }) {
  const chartData = data.map((d) => ({
    name: key(d.status),
    value: d.count,
    fill: `var(--color-${key(d.status)})`,
  }))

  return (
    <ChartContainer
      config={chartConfig}
      className="mx-auto aspect-auto h-[280px] w-full [&_.recharts-pie-label-text]:fill-foreground"
    >
      <PieChart>
        <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
        <Pie
          data={chartData}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={90}
          paddingAngle={3}
          strokeWidth={2}
        >
          {chartData.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} stroke="var(--background)" />
          ))}
        </Pie>
        <ChartLegend
          content={<ChartLegendContent nameKey="name" />}
          verticalAlign="bottom"
        />
      </PieChart>
    </ChartContainer>
  )
}
