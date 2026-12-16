import type { Metadata } from "next"

import { FLAGS, NUMBERS, getFlags, getNumber, type FlagKey, type NumberKey } from "@/lib/flags"
import { cleanupUpcoming } from "@/lib/cleanup"

import { FlagToggle } from "./flag-toggle"
import { NumberSetting } from "./number-setting"
import { RefreshCourses } from "./refresh-courses"

export const metadata: Metadata = { title: "Settings | Admin" }
export const dynamic = "force-dynamic"

export default async function SettingsPage() {
  const keys = Object.keys(NUMBERS) as NumberKey[]
  const [flags, numbers, plan] = await Promise.all([getFlags(), Promise.all(keys.map(getNumber)), cleanupUpcoming().catch(() => null)])
  const upcoming = plan ?? []
  const isRef = (v: object) => "group" in v && v.group === "referral"
  const flagKeys = Object.keys(FLAGS) as FlagKey[]
  const flagRow = (k: FlagKey) => <FlagToggle key={k} k={k} label={FLAGS[k].label} help={FLAGS[k].help} enabled={flags[k]} />
  const numberRow = (k: NumberKey) => <NumberSetting key={k} k={k} label={NUMBERS[k].label} help={NUMBERS[k].help} value={numbers[keys.indexOf(k)]} min={NUMBERS[k].min} max={NUMBERS[k].max} unit={NUMBERS[k].unit} phone={"phone" in NUMBERS[k]} />
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })
  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-[family-name:var(--font-display)] text-3xl uppercase tracking-[-0.01em]">Settings</h1>
        <p className="text-muted-foreground text-sm">Show or hide features on the website. Changes go live straight away.</p>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-2">
      <div className="flex flex-col gap-6">
      <ul className="divide-y rounded-xl border">
        {flagKeys.filter((k) => !isRef(FLAGS[k])).map(flagRow)}
        {keys.filter((k) => !isRef(NUMBERS[k])).map(numberRow)}
        <RefreshCourses />
      </ul>

      <section>
        <h2 className="text-base font-semibold">Automatic cleanup</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          People whose data is due for deletion in the next 30 days. {flags.auto_cleanup ? "Cleanup is on: these are deleted on their date." : "Cleanup is off: nothing is deleted until you turn it on above."}
        </p>
        {plan === null ? (
          <p className="mt-3 text-sm text-red-700">Couldn&apos;t load the list. Run the 20261221_retention.sql file in Supabase first.</p>
        ) : upcoming.length ? (
          <div className="mt-3 overflow-hidden rounded-xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted text-muted-foreground text-xs">
                <tr><th className="px-3 py-2 font-medium">Name</th><th className="px-3 py-2 font-medium">Phone</th><th className="px-3 py-2 font-medium">Why</th><th className="px-3 py-2 font-medium">Delete on</th></tr>
              </thead>
              <tbody>
                {upcoming.map((r) => (
                  <tr key={r.phone} className="border-t">
                    <td className="px-3 py-2">{r.name}</td>
                    <td className="px-3 py-2 tabular-nums">+91 {r.phone.slice(-10, -5)} {r.phone.slice(-5)}</td>
                    <td className="text-muted-foreground px-3 py-2">{r.reason}</td>
                    <td className={`px-3 py-2 tabular-nums ${r.dueNow ? "font-medium text-red-700" : ""}`}>{r.dueNow ? "Due now" : fmt(r.deleteOn)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 text-sm">Nobody is due in the next 30 days.</p>
        )}
      </section>
      </div>

      <section aria-labelledby="h-referral" className="overflow-hidden rounded-xl border">
        <div className="bg-muted/50 border-b px-4 py-3">
          <h2 id="h-referral" className="text-base font-semibold">Refer a friend</h2>
          <p className="text-muted-foreground text-sm">A student shares their student ID (CDG-0042) as a code. You give the discount and the reward at the centre; the Leads page works out both amounts.</p>
        </div>
        <ul className="divide-y">
          {flagKeys.filter((k) => isRef(FLAGS[k])).map(flagRow)}
          {keys.filter((k) => isRef(NUMBERS[k])).map(numberRow)}
        </ul>
        <div className="border-t px-4 py-3 text-sm">
          <p className="font-medium">Rules the website checks for you</p>
          <ul className="text-muted-foreground mt-1 list-disc space-y-0.5 pl-5">
            <li>Only students with a course Enrolled or Completed can refer.</li>
            <li>The code works only for a new number (no enquiry or student login before), and never for the student&apos;s own number.</li>
            <li>One friend, one reward: a number can be referred only once.</li>
            <li>The reward unlocks when the friend has joined and paid at least half of the course fee.</li>
            <li>After the limit above, no more rewards for that student.</li>
            <li>Mark reward given records the date, so it can&apos;t be given twice.</li>
          </ul>
        </div>
      </section>
      </div>
    </div>
  )
}
