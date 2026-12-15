"use client"

import { useState, useTransition } from "react"

import type { NumberKey } from "@/lib/flags"

import { setNumber } from "./actions"

export function NumberSetting({ k, label, help, value, min, max, unit }: { k: NumberKey; label: string; help: string; value: number; min: number; max: number; unit: string }) {
  const [v, setV] = useState(String(value))
  const [saved, setSaved] = useState(value)
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const save = () => {
    if (Number(v) === saved) return
    start(async () => {
      setError(null)
      try {
        await setNumber(k, Number(v))
        setSaved(Number(v))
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
          onChange={(e) => setV(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          aria-label={label}
          className="border-input bg-background h-9 w-16 rounded-md border px-2 text-right tabular-nums"
        />
        {unit}
      </label>
    </li>
  )
}
