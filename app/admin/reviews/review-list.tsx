"use client"

import { useState, useTransition } from "react"
import { Check, EyeOff, Star, Trash2 } from "lucide-react"

import { deleteReview, setReview } from "./actions"

export type AdminReview = { id: string; name: string; course: string | null; rating: number; body: string; status: "pending" | "approved" | "hidden"; updated_at: string }

const TABS = [["pending", "Waiting"], ["approved", "Live"], ["hidden", "Hidden"]] as const
const BTN = "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium transition-colors disabled:opacity-50"

export function ReviewList({ rows }: { rows: AdminReview[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(rows.some((r) => r.status === "pending") ? "pending" : "approved")
  const [sure, setSure] = useState<string | null>(null) // delete asks twice, no browser pop-up
  const [pending, start] = useTransition()
  const shown = rows.filter((r) => r.status === tab)
  const run = (fn: () => Promise<void>) => start(async () => { await fn(); setSure(null) })

  return (
    <>
      <div role="tablist" className="flex w-fit gap-1 rounded-lg border p-1 text-sm">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="rounded-md px-3 py-1.5 aria-selected:bg-muted aria-selected:font-medium">
            {label} <span className="text-muted-foreground tabular-nums">{rows.filter((r) => r.status === k).length}</span>
          </button>
        ))}
      </div>

      {!shown.length && <p className="text-muted-foreground rounded-lg border border-dashed p-8 text-center text-sm">Nothing here.</p>}

      <ul className="grid gap-3 lg:grid-cols-2">
        {shown.map((r) => (
          <li key={r.id} className="flex flex-col gap-3 rounded-xl border p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium">{r.name}</p>
                <p className="text-muted-foreground text-sm">{r.course ?? "No course"}</p>
              </div>
              <span className="flex" aria-label={`${r.rating} out of 5`}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />)}
              </span>
            </div>
            <p className="text-sm leading-relaxed">{r.body}</p>
            <div className="mt-auto flex flex-wrap gap-2">
              {r.status !== "approved" && <button disabled={pending} onClick={() => run(() => setReview(r.id, "approved"))} className={`${BTN} border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}><Check className="size-4" />Approve</button>}
              {r.status !== "hidden" && <button disabled={pending} onClick={() => run(() => setReview(r.id, "hidden"))} className={`${BTN} hover:bg-muted`}><EyeOff className="size-4" />Hide</button>}
              {sure === r.id ? (
                <button disabled={pending} onClick={() => run(() => deleteReview(r.id))} className={`${BTN} border-red-600 bg-red-600 text-white hover:bg-red-700`}><Trash2 className="size-4" />Tap again to delete</button>
              ) : (
                <button disabled={pending} onClick={() => setSure(r.id)} className={`${BTN} border-red-200 text-red-700 hover:bg-red-50`}><Trash2 className="size-4" />Delete</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
