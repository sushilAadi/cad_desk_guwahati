import type { Metadata } from "next"

import { FLAGS, getFlags, type FlagKey } from "@/lib/flags"

import { FlagToggle } from "./flag-toggle"

export const metadata: Metadata = { title: "Settings | Admin" }
export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const flags = await getFlags()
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
      </ul>
    </div>
  )
}
