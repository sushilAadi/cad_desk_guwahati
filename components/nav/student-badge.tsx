"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { UserRound } from "lucide-react"

/** Shows "Logged in" in the top bar only when a student is logged in. Hover shows their name and number. */
export function StudentBadge({ className }: { className: string }) {
  const [me, setMe] = useState<{ name: string; phone: string } | null>(null)
  useEffect(() => {
    fetch("/api/student/me").then((r) => r.json()).then(setMe).catch(() => {})
  }, [])
  if (!me) return null
  return (
    <Link href="/student" title={`${me.name} · ${me.phone}`} className={className}>
      <UserRound className="h-4 w-4" strokeWidth={1.75} />
      Logged in
    </Link>
  )
}
