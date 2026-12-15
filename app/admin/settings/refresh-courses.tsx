"use client"

import { useState, useTransition } from "react"
import { Check, RefreshCw } from "lucide-react"

import { refreshCourses } from "./actions"

export function RefreshCourses() {
  const [pending, start] = useTransition()
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  return (
    <li className="flex items-center justify-between gap-6 px-4 py-4">
      <div>
        <p className="font-medium">Refresh course list</p>
        <p className="text-muted-foreground text-sm">Courses are kept ready for a day so pages and the WhatsApp bot load fast. Tap this after you change a course in Supabase to show it now</p>
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null)
            try {
              await refreshCourses()
              setDone(true)
            } catch (e) {
              setError(e instanceof Error ? e.message : "Couldn't refresh")
            }
          })
        }
        className="hover:bg-muted inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors disabled:opacity-50"
      >
        {done && !pending ? <Check className="size-4" /> : <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} />}
        {done && !pending ? "Refreshed" : "Refresh"}
      </button>
    </li>
  )
}
