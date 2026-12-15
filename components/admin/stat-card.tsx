import { cn } from "@/lib/utils"

/** A number card: small label, big figure, one quiet line of context. */
export function StatCard({ label, value, hint, className }: { label: string; value: string; hint?: string; className?: string }) {
  return (
    <div className={cn("bg-card flex flex-col gap-2 rounded-xl border p-5", className)}>
      <span className="text-muted-foreground text-sm">{label}</span>
      <span className="text-3xl font-medium tracking-tight tabular-nums">{value}</span>
      {hint ? <span className="text-muted-foreground text-xs">{hint}</span> : null}
    </div>
  )
}
