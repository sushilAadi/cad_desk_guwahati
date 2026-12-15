"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { UserRound, X } from "lucide-react"

import { LoginPanel } from "@/app/student/forms"

type Me = { name: string; phone: string } | null

/** Top bar: "Student login" opens the login in a dialog on the same page; once logged in, "Logged in" (hover: name and number). */
export function StudentBadge({ className }: { className: string }) {
  const [me, setMe] = useState<Me>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  const load = useCallback(() => {
    fetch("/api/student/me").then((r) => r.json()).then(setMe).catch(() => {})
  }, [])
  useEffect(load, [load])

  const done = useCallback(() => {
    dialog.current?.close()
    load()
  }, [load])

  if (me) {
    return (
      <Link href="/student" title={`${me.name} · ${me.phone}`} className={className}>
        <UserRound className="h-4 w-4" strokeWidth={1.75} />
        Logged in
      </Link>
    )
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={className}>
        <UserRound className="h-4 w-4" strokeWidth={1.75} />
        Student login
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
