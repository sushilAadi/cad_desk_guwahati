"use client"

import { useOptimistic, useState, useTransition } from "react"

import type { FlagKey } from "@/lib/flags"

import { setFlag } from "./actions"

export function FlagToggle({ k, label, help, enabled }: { k: FlagKey; label: string; help: string; enabled: boolean }) {
  const [on, setOn] = useOptimistic(enabled)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  return (
    <li className="flex items-center justify-between gap-6 px-4 py-4">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground text-sm">{help}</p>
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null)
            setOn(!on)
            try {
              await setFlag(k, !on)
            } catch (e) {
              setError(e instanceof Error ? e.message : "Couldn't save")
            }
          })
        }
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-emerald-600" : "bg-muted-foreground/30"}`}
      >
        <span className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
      </button>
    </li>
  )
}
