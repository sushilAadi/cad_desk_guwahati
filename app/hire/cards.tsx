"use client"

import { useEffect, useRef, useState } from "react"
import { animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react"
import { ArrowDown, ArrowUpRight, RotateCcw, Search, X } from "lucide-react"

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

/** One hanging student card. `wa` set: back shows "Hire this student" (hire page); unset: own-profile preview. */
export function Card({ c, i, wa }: { c: HireCard; i: number; wa?: string }) {
  const [back, setBack] = useState(false)
  const h = HANG[i % 4]!
  const face = "absolute inset-0 flex flex-col rounded-2xl border border-black/5 bg-[#f4f4f5] p-3 text-[#111] shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] [backface-visibility:hidden]"
  const hire = `https://wa.me/${wa}?text=${encodeURIComponent(`Hello CAD Desk, we would like to hire student ${c.id} (${c.name}).`)}`
  // the card is a pendulum hung from its pin: drag sideways to swing it, let go and it swings back and settles
  const angle = useMotionValue(h.tilt + 10)
  const swing = (velocity = 0) => animate(angle, h.tilt, { type: "spring", stiffness: 55, damping: 3.5, velocity })
  useEffect(() => {
    const a = swing() // a little swing when the page opens
    return () => a.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on mount
  }, [])
  const moved = useRef(false) // a drag must not also flip the card
  const pan = (_: PointerEvent, p: PanInfo) => (moved.current = true, angle.set(h.tilt + Math.max(-40, Math.min(40, -p.offset.x * 0.18))))
  const flip = () => setBack((b) => !b)
  return (
    <div className="relative flex flex-col items-center">
      <motion.div
        style={{ rotate: angle, transformOrigin: "50% 0" }}
        onPan={pan}
        onPanEnd={(_, p) => swing(-p.velocity.x * 0.12)}
        onPointerDown={() => (moved.current = false)}
        onTap={(e) => !moved.current && !(e.target as Element).closest("a") && flip()}
        className="flex w-full touch-pan-y select-none flex-col items-center"
      >
      <Thread drop={h.drop} bend={useTransform(angle, (a) => (a - h.tilt) * 0.5)} />
      <div className="w-full max-w-[240px]">
        <div
          role="button"
          tabIndex={0}
          aria-label={`${c.name}: ${back ? "show front" : "show course and skills"}`}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip())}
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
            <p className="mt-3 px-1 text-base font-medium leading-snug md:text-xl">{c.name}</p>
            <p className="truncate px-1 pb-1 text-sm leading-6 text-black/55">{c.course || "CAD Desk student"}</p>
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
            <div className="mt-3 flex items-center gap-2.5 px-1">
              <span className={`grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white ${BG[i % 4]}`}>
                {c.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- storage URL
                  <img src={c.photo} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <span className="text-sm font-semibold text-black/50">{initials(c.name)}</span>
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-base font-medium leading-tight md:text-lg">{c.name}</p>
                <p className="truncate pb-0.5 text-sm leading-5 text-black/55">{c.course || "CAD Desk student"}</p>
              </div>
            </div>
            <p className="mt-2 px-1 text-[10px] md:mt-4 uppercase tracking-wide text-black/50">Skills</p>
            <div className="mt-1.5 flex min-h-0 flex-1 flex-wrap content-start gap-1 overflow-hidden px-1 md:gap-1.5">
              {c.skills.length ? (
                c.skills.map((s) => (
                  <span key={s} className="rounded-full border border-black/15 px-2 py-0.5 text-[10px] text-black/75 md:text-xs">{s}</span>
                ))
              ) : (
                <span className="text-sm text-black/50">Ask us for details</span>
              )}
            </div>
            {wa && <a
              href={hire}
              target="_blank"
              rel="noopener"
              onClick={(e) => e.stopPropagation()}
              className="mt-2 inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg bg-brand text-xs md:h-10 md:rounded-xl md:text-sm font-medium text-white transition-colors hover:bg-brand-deep"
            >
              Hire this student <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
            </a>}
          </div>
        </div>
      </div>
      </motion.div>
    </div>
  )
}

/** A real-looking thread: two twisted strands, bowing a little against the swing, ending in a small ring clip. */
function Thread({ drop, bend }: { drop: number; bend: import("motion/react").MotionValue<number> }) {
  const d = useTransform(bend, (b) => `M6 0 Q${6 - b} ${drop / 2} 6 ${drop - 8}`)
  return (
    <svg aria-hidden width="12" height={drop} viewBox={`0 0 12 ${drop}`} className="relative z-10 -mb-[6px] overflow-visible text-ink-3">
      <motion.path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.55" />
      <motion.path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="1.5 2.5" opacity="0.9" />
      <circle cx="6" cy={drop - 4} r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

type Page = { cards: HireCard[]; total: number; more: boolean }

/** Rows of up to 4 cards hanging from a line. Search waits 300ms after typing stops, cancels any older request, and loads 20 at a time. */
export function HangingCards({ initial, wa }: { initial: Page; wa: string }) {
  const [q, setQ] = useState("")
  const [data, setData] = useState<Page>(initial)
  const [loading, setLoading] = useState(false)
  const ctl = useRef<AbortController | null>(null)
  const first = useRef(true)

  const load = (query: string, page: number, append: boolean) => {
    ctl.current?.abort() // an older request must never overwrite a newer one
    const c = (ctl.current = new AbortController())
    setLoading(true)
    fetch(`/api/hire?q=${encodeURIComponent(query)}&page=${page}`, { signal: c.signal })
      .then((r) => r.json() as Promise<Page>)
      .then((d) => setData((prev) => (append ? { ...d, cards: [...prev.cards, ...d.cards] } : d)))
      .catch(() => {})
      .finally(() => !c.signal.aborted && setLoading(false))
  }

  useEffect(() => {
    if (first.current) return void (first.current = false) // the first page came with the page, no request
    const t = setTimeout(() => load(q.trim(), 0, false), 300)
    return () => clearTimeout(t)
  }, [q])
  useEffect(() => () => ctl.current?.abort(), [])

  const [per, setPer] = useState(4)
  useEffect(() => {
    const mq = matchMedia("(min-width: 768px)")
    const set = () => setPer(mq.matches ? 4 : 2)
    set()
    mq.addEventListener("change", set)
    return () => mq.removeEventListener("change", set)
  }, [])
  const cards = data.cards
  const rows: HireCard[][] = []
  for (let i = 0; i < cards.length; i += per) rows.push(cards.slice(i, i + per))
  const searching = q.trim().length > 0

  return (
    <div className="mt-10">
      <label className="flex max-w-[480px] items-center gap-2 rounded-xl border border-line bg-paper px-3.5 focus-within:border-ink/40">
        <Search className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.75} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value.replace(/[^\p{L}\p{N} ,+.#&/()-]/gu, ""))}
          maxLength={120}
          placeholder="Search by course, e.g. AutoCAD, Revit"
          aria-label="Search students by course or skill. Separate several with commas."
          className="h-11 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-3"
        />
        {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="text-ink-3 hover:text-ink"><X className="h-4 w-4" /></button>}
      </label>
      <p className="mt-2 text-xs text-ink-3" aria-live="polite">
        {loading ? "Searching" : searching ? `${data.total} ${data.total === 1 ? "student matches" : "students match"}` : ""}
      </p>
      {!loading && !cards.length && <p className="mt-8 text-ink-2">{searching ? "No student matches that yet. " : "No students on the list right now. "}Call us on +91 86382 70013 and we will find one for you.</p>}

      <div className={`mt-8 space-y-14 transition-opacity ${loading ? "opacity-60" : ""}`}>
        {rows.map((row, r) => (
          // content-visibility: the browser skips drawing rows that are off screen
          <div key={r} className="relative pb-10 [contain-intrinsic-size:auto_460px] [content-visibility:auto]">
            <svg aria-hidden className="absolute inset-x-0 top-0 h-6 w-full" viewBox="0 0 100 6" preserveAspectRatio="none">
              <path d="M0 0.5 Q50 6 100 0.5" fill="none" stroke="currentColor" strokeWidth="1.6" opacity="0.5" className="text-ink-3" vectorEffect="non-scaling-stroke" />
              <path d="M0 0.5 Q50 6 100 0.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.5 2.5" className="text-ink-3" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
              {row.map((c, i) => (
                <Card key={c.id} c={c} i={r * per + i} wa={wa} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {data.more && (
        <div className="mt-14 flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={() => load(q.trim(), Math.ceil(cards.length / 20), true)}
            className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-ink pl-6 pr-2 text-sm font-medium text-paper transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? "Loading students" : "Show more students"}
            <span className="grid h-8 w-8 place-items-center rounded-full bg-paper text-ink transition-transform group-hover:translate-y-0.5">
              {loading ? <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" /> : <ArrowDown className="h-4 w-4" strokeWidth={2} />}
            </span>
          </button>
          <p className="text-xs text-ink-3">Showing {cards.length} of {data.total}</p>
        </div>
      )}
    </div>
  )
}
