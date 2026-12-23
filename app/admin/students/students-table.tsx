"use client"

import { useMemo, useState, useTransition } from "react"
import { Search, Trash2 } from "lucide-react"

import type { Student } from "@/lib/student"
import { deleteStudent, pinLinkMessage, setStudent } from "./actions"
import { WhatsAppIcon } from "@/components/icons/whatsapp"

const INTERNSHIP: Record<Student["internship"], string> = {
  none: "No",
  requested: "Asked to join",
  doing: "Doing",
  done_requested: "Says completed",
  done: "Completed",
}
const JOB: Record<Student["job"], string> = { none: "No", requested: "Asked", yes: "On the list", no: "Not approved" }

const needsYou = (s: Student) => s.internship === "requested" || s.internship === "done_requested" || s.job === "requested"
const BTN = "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-50"
const PRIMARY = "rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"

function Row({ s, hasPin }: { s: Student; hasPin: boolean }) {
  const [pending, start] = useTransition()
  const [sure, setSure] = useState(false)
  const set = (key: Parameters<typeof setStudent>[1], v: string | boolean) => start(() => setStudent(s.id, key, v))

  const request =
    s.internship === "requested" ? { text: "Asked to join an internship", yes: () => set("internship", "doing"), no: () => set("internship", "none") }
    : s.internship === "done_requested" ? { text: "Says the internship is completed", yes: () => set("internship", "done"), no: () => set("internship", "doing") }
    : s.job === "requested" ? { text: "Asked to join job referrals", yes: () => set("job", "yes"), no: () => set("job", "no") }
    : null

  return (
    <tr className="border-b align-top last:border-0">
      <td className="w-[300px] px-3 py-3">
        <div className="font-medium">{s.name}</div>
        <div className="text-muted-foreground font-mono text-xs">
          CDG-{String(s.code).padStart(4, "0")} · +91 {s.phone.slice(2, 7)} {s.phone.slice(7)}
        </div>
        {s.course && <div className="text-muted-foreground mt-0.5 text-xs">{s.course}</div>}
      </td>
      <td className="px-3 py-3">
        {request ? (
          <div className="flex flex-col gap-2">
            <span className="text-sm">{request.text}</span>
            <div className="flex gap-2">
              <button disabled={pending} onClick={request.yes} className={PRIMARY}>Confirm</button>
              <button disabled={pending} onClick={request.no} className={BTN}>Not now</button>
            </div>
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">Nothing to do</span>
        )}
      </td>
      <td className="px-3 py-3">
        <select aria-label="Internship" disabled={pending} value={s.internship} onChange={(e) => set("internship", e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm">
          {Object.entries(INTERNSHIP).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </td>
      <td className="px-3 py-3">
        <select aria-label="Job referral" disabled={pending} value={s.job} onChange={(e) => set("job", e.target.value)} className="rounded-md border bg-transparent px-2 py-1 text-sm">
          {Object.entries(JOB).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </td>
      <td className="px-3 py-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" role="switch" checked={s.is_external} disabled={pending} onChange={(e) => set("is_external", e.target.checked)} />
          External
        </label>
      </td>
      <td className="px-3 py-3">
        <div className={`mb-1.5 text-xs font-medium ${hasPin ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600"}`}>{hasPin ? "PIN set" : "PIN not set"}</div>
        <button
          disabled={pending}
          title="Use when the student lost or changed their phone. Open this on the phone with 86382 70013."
          onClick={() => start(async () => { window.open(await pinLinkMessage(s.id), "_blank", "noopener") })}
          className={`${BTN} inline-flex items-center gap-1.5`}
        >
          <WhatsAppIcon className="size-3.5" /> Send PIN link
        </button>
        <button
          disabled={pending}
          onClick={() => (sure ? start(() => deleteStudent(s.id)) : setSure(true))}
          onBlur={() => setSure(false)}
          title={sure ? "Tap again to delete" : "Delete student"}
          aria-label={sure ? "Tap again to delete" : "Delete student"}
          className={`ml-2 inline-grid size-7 place-items-center rounded-md border align-top transition-colors disabled:opacity-50 ${sure ? "border-red-600 bg-red-600 text-white hover:bg-red-700" : "border-red-200 text-red-600 hover:bg-red-50"}`}
        >
          <Trash2 className="size-3.5" />
        </button>
      </td>
    </tr>
  )
}

export function StudentsTable({ students, pinIds }: { students: Student[]; pinIds: string[] }) {
  const waiting = students.filter(needsYou)
  const [tab, setTab] = useState<"requests" | "all">(waiting.length ? "requests" : "all")
  const [q, setQ] = useState("")

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    const digits = t.replace(/\D/g, "")
    return (tab === "requests" ? waiting : students).filter(
      (s) => !t || s.name.toLowerCase().includes(t) || (digits.length >= 3 && s.phone.includes(digits)) || `cdg-${String(s.code).padStart(4, "0")}`.includes(t)
    )
  }, [tab, q, students, waiting])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" className="flex gap-1 rounded-lg border p-1 text-sm">
          {([["requests", `Requests (${waiting.length})`], ["all", `All students (${students.length})`]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="rounded-md px-3 py-1.5 aria-selected:bg-muted aria-selected:font-medium">
              {l}
            </button>
          ))}
        </div>
        <label className="relative">
          <Search className="text-muted-foreground absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or CDG id" className="rounded-lg border bg-transparent py-2 pl-8 pr-3 text-sm" />
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-left">
          <thead className="bg-muted/50 text-muted-foreground text-xs">
            <tr>
              <th className="px-3 py-2 font-medium">Student</th>
              <th className="px-3 py-2 font-medium">Waiting for you</th>
              <th className="px-3 py-2 font-medium">Internship</th>
              <th className="px-3 py-2 font-medium">Job referral</th>
              <th className="px-3 py-2 font-medium">Outside student</th>
              <th className="px-3 py-2 font-medium">PIN</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((s) => <Row key={s.id} s={s} hasPin={pinIds.includes(s.id)} />) : (
              <tr><td colSpan={6} className="text-muted-foreground px-3 py-8 text-center text-sm">{tab === "requests" ? "No requests waiting." : "No students yet."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
