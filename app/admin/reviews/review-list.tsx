"use client"

import { useState, useTransition } from "react"
import { Check, EyeOff, Star, Trash2 } from "lucide-react"

import { GoogleG } from "@/components/icons/google"

import { deleteReview, fetchGoogleReviews, setReview } from "./actions"

export type AdminReview = { id: string; name: string; course: string | null; rating: number; body: string; status: "pending" | "approved" | "hidden"; updated_at: string; source?: "student" | "google"; author_url?: string | null; published_at?: string | null; phone: string | null; studied: "Learning" | "Completed" | null }

const TABS = [["pending", "Waiting"], ["approved", "Live"], ["hidden", "Hidden"]] as const
const BTN = "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium transition-colors disabled:opacity-50"

export function ReviewList({ rows }: { rows: AdminReview[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(rows.some((r) => r.status === "pending") ? "pending" : "approved")
  const [sure, setSure] = useState<string | null>(null) // delete asks twice, no browser pop-up
  const [pending, start] = useTransition()
  const shown = rows.filter((r) => r.status === tab)
  const run = (fn: () => Promise<void>) => start(async () => { await fn(); setSure(null) })
  const [got, setGot] = useState<string | null>(null)
  const getGoogle = () =>
    start(async () => {
      try {
        const n = await fetchGoogleReviews()
        setGot(n ? `${n} new Google ${n === 1 ? "review" : "reviews"} added to Waiting` : "No new Google reviews (Google sends the latest 5)")
        if (n) setTab("pending")
      } catch (e) {
        setGot(e instanceof Error ? e.message : "Couldn't reach Google")
      }
    })

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
      <div role="tablist" className="flex w-fit gap-1 rounded-lg border p-1 text-sm">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="rounded-md px-3 py-1.5 aria-selected:bg-muted aria-selected:font-medium">
            {label} <span className="text-muted-foreground tabular-nums">{rows.filter((r) => r.status === k).length}</span>
          </button>
        ))}
      </div>
        <button type="button" disabled={pending} onClick={getGoogle} className={`${BTN} hover:bg-muted`}><GoogleG />Get Google reviews now</button>
        {got && <span className="text-muted-foreground text-sm">{got}</span>}
      </div>

      <div className="overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-separate border-spacing-0 text-left text-sm">
            <caption className="sr-only">Reviews</caption>
            <thead className="bg-muted text-muted-foreground text-xs">
              <tr>
                {["Student", "Rating", "Review", "Sent", "Actions"].map((h) => (
                  <th key={h} scope="col" className={`border-r border-b px-3 py-2.5 font-medium last:border-r-0 ${h === "Review" ? "w-[420px]" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const cell = "border-r border-b px-3 py-3 align-top last:border-r-0"
                return (
                  <tr key={r.id} className={`bg-background hover:bg-muted/40 transition-colors ${pending ? "opacity-60" : ""}`}>
                    <td className={cell}>
                      {r.source === "google" ? (
                        <>
                          <p className="flex items-center gap-1.5 font-medium"><GoogleG />{r.name}</p>
                          <p className="text-muted-foreground text-xs">Google review{r.author_url ? <> · <a href={r.author_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">profile</a></> : null}</p>
                        </>
                      ) : (
                        <>
                      <p className="font-medium">{r.name}</p>
                      <p className="text-muted-foreground text-xs">{r.course ?? "No course"}</p>
                      {r.phone && <p className="text-muted-foreground mt-1 text-xs tabular-nums">+91 {r.phone.slice(-10, -5)} {r.phone.slice(-5)}</p>}
                      <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${r.studied === "Completed" ? "bg-blue-100 text-blue-800" : r.studied === "Learning" ? "bg-emerald-100 text-emerald-800" : r.phone ? "bg-red-100 text-red-800" : "bg-muted text-muted-foreground"}`}>
                        {r.studied ?? (r.phone ? "Not a student yet" : "Account deleted")}
                      </span>
                        </>
                      )}
                    </td>
                    <td className={`${cell} whitespace-nowrap`}>
                      <span className="flex" aria-label={`${r.rating} out of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />)}
                      </span>
                    </td>
                    <td className={`${cell} leading-relaxed`}>{r.body}</td>
                    <td className={`${cell} whitespace-nowrap tabular-nums`}>{new Date(r.published_at ?? r.updated_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}</td>
                    <td className={cell}>
                      <div className="flex flex-wrap gap-2">
                        {r.status !== "approved" && <button disabled={pending} onClick={() => run(() => setReview(r.id, "approved"))} className={`${BTN} border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}><Check className="size-4" />Approve</button>}
                        {r.status !== "hidden" && <button disabled={pending} onClick={() => run(() => setReview(r.id, "hidden"))} className={`${BTN} hover:bg-muted`}><EyeOff className="size-4" />Hide</button>}
                        {r.source === "google" ? null : sure === r.id ? (
                          <button disabled={pending} onClick={() => run(() => deleteReview(r.id))} className={`${BTN} border-red-600 bg-red-600 text-white hover:bg-red-700`}><Trash2 className="size-4" />Tap again to delete</button>
                        ) : (
                          <button disabled={pending} onClick={() => setSure(r.id)} className={`${BTN} border-red-200 text-red-700 hover:bg-red-50`}><Trash2 className="size-4" />Delete</button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!shown.length && (
                <tr>
                  <td colSpan={5} className="text-muted-foreground p-8 text-center">Nothing here</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
