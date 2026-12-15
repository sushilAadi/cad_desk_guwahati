import type { Metadata } from "next"

import { FLAGS, NUMBERS, getFlags, getNumber, type FlagKey, type NumberKey } from "@/lib/flags"

import { FlagToggle } from "./flag-toggle"
import { NumberSetting } from "./number-setting"
import { RefreshCourses } from "./refresh-courses"

export const metadata: Metadata = { title: "Settings | Admin" }
export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const keys = Object.keys(NUMBERS) as NumberKey[]
  const [flags, numbers] = await Promise.all([getFlags(), Promise.all(keys.map(getNumber))])
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Settings</h1>
        <p className="text-muted-foreground text-sm">Show or hide features on the website. Changes go live straight away.</p>
      </div>
      <ul className="max-w-2xl divide-y rounded-xl border">
        {(Object.keys(FLAGS) as FlagKey[]).map((k) => (
          <FlagToggle key={k} k={k} label={FLAGS[k].label} help={FLAGS[k].help} enabled={flags[k]} />
        ))}
        {keys.map((k, i) => (
          <NumberSetting key={k} k={k} label={NUMBERS[k].label} help={NUMBERS[k].help} value={numbers[i]} min={NUMBERS[k].min} max={NUMBERS[k].max} />
        ))}
        <RefreshCourses />
      </ul>
    </div>
  )
}
