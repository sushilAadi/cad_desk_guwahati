"use client"

import { useState } from "react"
import { ArrowUpRight, RotateCcw } from "lucide-react"

export type HireCard = { id: string; name: string; course: string | null; skills: string[]; photo: string | null }

// per-card hang: string length (px) and tilt, repeating across each row of 4
const HANG = [
  { drop: 36, tilt: -3 },
  { drop: 96, tilt: 2 },
  { drop: 64, tilt: -1 },
  { drop: 96, tilt: 2.5 },
]
const BG = ["bg-[#f3d6ec]", "bg-[#ddd6f3]", "bg-[#f1c27d]", "bg-[#e3dcf2]"]

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()

function Card({ c, i, wa }: { c: HireCard; i: number; wa: string }) {
  const [back, setBack] = useState(false)
  const h = HANG[i % 4]!
  const face = "absolute inset-0 flex flex-col rounded-2xl border border-black/5 bg-[#f4f4f5] p-3 text-[#111] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] [backface-visibility:hidden]"
  const hire = `https://wa.me/${wa}?text=${encodeURIComponent(`Hello CAD Desk, we would like to hire student ${c.id} (${c.name}).`)}`
  return (
    <div className="relative flex flex-col items-center" style={{ paddingTop: h.drop }}>
      {/* string + clip, only where the line across the row is drawn */}
      <span aria-hidden className="absolute top-0 hidden w-px bg-ink-3/70 md:block" style={{ height: h.drop - 4 }} />
      <span aria-hidden className="absolute hidden h-3 w-3 rounded-full border-2 border-ink-3/70 bg-paper-card md:block" style={{ top: h.drop - 10 }} />
      <div
        className="w-full max-w-[240px] origin-top transition-transform duration-300 md:[transform:rotate(var(--tilt))]"
        style={{ ["--tilt" as string]: `${h.tilt}deg` }}
      >
        <div
          role="button"
          tabIndex={0}
          aria-label={`${c.name}: ${back ? "show front" : "show course and skills"}`}
          onClick={() => setBack((b) => !b)}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setBack((b) => !b))}
          className="relative aspect-[3/4.2] w-full cursor-pointer transition-transform duration-500 [transform-style:preserve-3d]"
          style={{ transform: back ? "rotateY(180deg)" : undefined }}
        >
          {/* front */}
          <div className={face}>
            <div className="flex justify-between px-1 text-[9px] uppercase tracking-wide text-black/50">
              <span>Student · CAD Desk</span>
              <span>#{String(i + 1).padStart(2, "0")}</span>
            </div>
            <div className={`mt-2 aspect-square w-full overflow-hidden rounded-xl ${BG[i % 4]}`}>
              {c.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- storage URL, already WebP
                <img src={c.photo} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
              ) : (
                <span className="grid h-full place-items-center text-5xl font-semibold text-black/40">{initials(c.name)}</span>
              )}
            </div>
            <p className="mt-3 px-1 text-xl font-medium leading-tight">{c.name}</p>
            <p className="truncate px-1 text-sm text-black/55">{c.course || "CAD Desk student"}</p>
            <div className="mt-auto flex items-center justify-between border-t border-black/10 px-1 pt-2.5">
              <span className="text-[10px] uppercase tracking-wide text-black/60">View profile</span>
              <span className="grid h-7 w-7 place-items-center rounded-full bg-[#111] text-white">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
            </div>
          </div>

          {/* back */}
          <div className={`${face} [transform:rotateY(180deg)]`}>
            <div className="flex justify-between px-1 text-[9px] uppercase tracking-wide text-black/50">
              <span>{c.id}</span>
              <RotateCcw className="h-3 w-3" strokeWidth={2} />
            </div>
            <p className="mt-3 px-1 text-xl font-medium leading-tight">{c.name}</p>
            <p className="px-1 text-sm text-black/55">{c.course || "CAD Desk student"}</p>
            <p className="mt-4 px-1 text-[10px] uppercase tracking-wide text-black/50">Skills</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
              {c.skills.length ? (
                c.skills.map((s) => (
                  <span key={s} className="rounded-full border border-black/15 px-2 py-0.5 text-xs text-black/75">{s}</span>
                ))
              ) : (
                <span className="text-sm text-black/50">Ask us for details</span>
              )}
            </div>
            <a
              href={hire}
              target="_blank"
              rel="noopener"
              onClick={(e) => e.stopPropagation()}
              className="mt-auto inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand text-sm font-medium text-white transition-colors hover:bg-brand-deep"
            >
              Hire this student <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

/** Rows of up to 4 cards hanging from a line, like a photo string. Tap a card to flip it. */
export function HangingCards({ cards, wa }: { cards: HireCard[]; wa: string }) {
  const rows: HireCard[][] = []
  for (let i = 0; i < cards.length; i += 4) rows.push(cards.slice(i, i + 4))
  return (
    <div className="mt-12 space-y-14">
      {rows.map((row, r) => (
        <div key={r} className="relative">
          <svg aria-hidden className="absolute inset-x-0 top-0 hidden h-6 w-full md:block" viewBox="0 0 100 6" preserveAspectRatio="none">
            <path d="M0 0.5 Q50 6 100 0.5" fill="none" stroke="currentColor" strokeWidth="0.15" className="text-ink-3" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4 md:gap-6">
            {row.map((c, i) => (
              <Card key={c.id} c={c} i={r * 4 + i} wa={wa} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
