"use client"

import { useState, useTransition } from "react"
import { Check } from "lucide-react"

import type { NumberKey } from "@/lib/flags"

import { setNumber } from "./actions"

export function NumberSetting({ k, label, help, value, min, max, unit }: { k: NumberKey; label: string; help: string; value: number; min: number; max: number; unit: string }) {
  const [v, setV] = useState(String(value))
  const [saved, setSaved] = useState(value)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [justSaved, setJustSaved] = useState(false)
  const changed = v.trim() !== "" && Number(v) !== saved

  const save = () => {
    if (!changed) return
    start(async () => {
      setError(null)
      try {
        await setNumber(k, Number(v))
        setSaved(Number(v))
        setJustSaved(true)
        setTimeout(() => setJustSaved(false), 2500)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't save")
      }
    })
  }

  return (
    <li className="flex items-center justify-between gap-6 px-4 py-4">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-muted-foreground text-sm">{help}</p>
        {error ? <p className="text-destructive text-xs">{error}</p> : null}
      </div>
      <label className="flex shrink-0 items-center gap-2 text-sm">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={v}
          disabled={pending}
          onChange={(e) => (setV(e.target.value), setJustSaved(false))}
          onKeyDown={(e) => e.key === "Enter" && save()}
          aria-label={label}
          className="border-input bg-background h-9 w-16 rounded-md border px-2 text-right tabular-nums"
        />
        {unit}
        {justSaved && !changed ? (
          <span role="status" className="inline-flex h-9 w-20 items-center justify-center gap-1 rounded-md bg-emerald-100 text-xs font-medium text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100">
            <Check className="size-3.5" /> Saved
          </span>
        ) : (
          <button type="button" onClick={save} disabled={!changed || pending} className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 w-20 rounded-md text-xs font-medium disabled:opacity-40">
            {pending ? "Saving…" : "Save"}
          </button>
        )}
      </label>
    </li>
  )
}
