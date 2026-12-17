"use client"

import { useEffect, useState } from "react"

import { SITE_RATING } from "@/lib/site"

/** Google star rating: shows the saved number first, then the live one from /api/rating (cached a day). */
export function GoogleRatingScore() {
  const [score, setScore] = useState(SITE_RATING.score)
  useEffect(() => {
    fetch("/api/rating")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { score?: string } | null) => d?.score && setScore(d.score))
      .catch(() => {})
  }, [])
  return <span className="font-medium text-white">{score}</span>
}
