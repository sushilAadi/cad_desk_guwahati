"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { UserRound, X } from "lucide-react"

import { LoginPanel } from "@/app/student/forms"

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("")

type Me = { name: string; phone: string } | null

/** Navbar: "Student login" opens the login in a dialog on the same page; once logged in, "Logged in" (hover: name and number). */
export function StudentBadge() {
  const [me, setMe] = useState<Me>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  const load = useCallback(() => {
    fetch("/api/student/me", { cache: "no-store" }).then((r) => r.json()).then(setMe).catch(() => {})
  }, [])
  const path = usePathname()
  useEffect(load, [load, path]) // re-check on every page change, so logging out clears the name
  useEffect(() => {
    addEventListener("student:changed", load)
    return () => removeEventListener("student:changed", load)
  }, [load])

  const done = useCallback(() => {
    dialog.current?.close()
    load()
  }, [load])

  if (me) {
    return (
      <Link
        href="/student"
        data-student
        title={`${me.name} · ${me.phone}`}
        aria-label={`Logged in as ${me.name}, ${me.phone}`}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#ffd400] px-1.5 text-sm font-medium text-[#111] transition-colors hover:bg-[#ffe14d] sm:px-3"
      >
        <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-[#111] text-[11px] font-semibold text-[#ffd400] sm:hidden">
          {initials(me.name)}
        </span>
        <UserRound className="hidden h-4 w-4 shrink-0 sm:block" strokeWidth={1.75} />
        <span className="hidden max-w-[160px] truncate sm:inline lg:max-w-[90px] xl:max-w-[160px]">{me.name}</span>
        <span className="hidden font-mono text-xs xl:inline">{me.phone}</span>
      </Link>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Student login"
        className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line px-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/40"
      >
        <UserRound className="h-4 w-4" strokeWidth={1.75} />
        <span className="hidden lg:inline">Student login</span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Student login"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-2xl border border-line bg-paper-card p-0 text-ink backdrop:bg-black/60"
      >
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Student login</h2>
            <button type="button" onClick={() => dialog.current?.close()} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-md text-ink-3 hover:text-ink">
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
          <LoginPanel bare onDone={done} />
        </div>
      </dialog>
    </>
  )
}
