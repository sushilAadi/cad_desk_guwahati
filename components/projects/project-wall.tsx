"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Box, Check, Link2, Maximize2, Minimize2, X } from "lucide-react"
import { PROJECTS, shotSrc, type Project } from "@/lib/projects"
import { WhatsAppIcon } from "@/components/icons/whatsapp"
import { projectChat } from "@/lib/project-chat"
import { ProjectView } from "./project-view"

const BTN = "h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper-raised"
const EASE = [0.22, 1, 0.36, 1] as const
const CATEGORIES = [...new Set(PROJECTS.map((p) => p.category))]
type Open = { project: Project; live: boolean }
const WALLS = [
  [2, "flex gap-3 md:gap-4 lg:hidden"],
  [3, "hidden gap-4 lg:flex xl:hidden"],
  [4, "hidden gap-4 xl:flex"],
] as const

/** Each project goes to the shortest column. The last column starts with the client tile, so that one stays at the top right. */
function columns(tiles: Project[], count: number) {
  const lists: Project[][] = Array.from({ length: count }, () => [])
  const heights: number[] = lists.map((_, i) => (i === count - 1 ? 0.8 : 0))
  for (const p of tiles) {
    const i = heights.indexOf(Math.min(...heights))
    lists[i].push(p)
    heights[i] += p.shots[0].h / p.shots[0].w + 0.2 // picture and its two lines of text
  }
  return lists
}

/** Pinterest-style wall. A tile opens its project in a side panel; the address becomes the project's own page, so Back closes it and the link can be shared. */
export function ProjectWall() {
  const [open, setOpen] = useState<Open | null>(null)
  const [cat, setCat] = useState<string | null>(null)

  useEffect(() => {
    const back = () => setOpen(null)
    addEventListener("popstate", back)
    return () => removeEventListener("popstate", back)
  }, [])

  const show = (t: Open) => {
    window.history.pushState(null, "", `/projects/${t.project.slug}`)
    setOpen(t)
  }
  const tiles = PROJECTS.filter((p) => !cat || p.category === cat)

  return (
    <>
      {CATEGORIES.length > 1 ? (
        <div role="group" aria-label="Type of project" className="mb-6 flex flex-wrap gap-2">
          {[null, ...CATEGORIES].map((c) => (
            <button key={c ?? "all"} type="button" aria-pressed={cat === c} onClick={() => setCat(c)} className="h-11 rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-paper-raised aria-pressed:bg-ink aria-pressed:text-paper">
              {c ?? "All"}
            </button>
          ))}
        </div>
      ) : null}
      {/* one wall per screen width; only the fitting one is shown */}
      {WALLS.map(([count, width]) => (
        <div key={count} className={width}>
          {columns(tiles, count).map((list, c) => (
            <ul key={c} className="flex min-w-0 flex-1 flex-col gap-4">
              {c === count - 1 ? <ClientTile /> : null}
              {list.map((p) => (
                <Tile key={p.slug} p={p} eager={tiles.indexOf(p) < 4} show={show} />
              ))}
            </ul>
          ))}
        </div>
      ))}
      <AnimatePresence>{open ? <Panel key={open.project.slug} open={open} onClose={() => window.history.back()} /> : null}</AnimatePresence>
    </>
  )
}

function Tile({ p, eager, show }: { p: Project; eager: boolean; show: (t: Open) => void }) {
  const s = p.shots[0]
  return (
    <li className="relative">
      <Link
        href={`/projects/${p.slug}`}
        prefetch={false}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return // new tab: the project's own page
          e.preventDefault()
          show({ project: p, live: false })
        }}
        className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <span className="block overflow-hidden rounded-2xl bg-paper-raised">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shotSrc(p, s)} width={s.w} height={s.h} alt={`${p.title}: ${s.title}`} loading={eager ? "eager" : "lazy"} className="block h-auto w-full transition-[filter] duration-300 group-hover:brightness-75" />
        </span>
        <span className="block px-1 pt-2 text-sm font-medium text-ink">{s.title}</span>
        <span className="block px-1 text-xs text-ink-3">{p.title}</span>
      </Link>
      {p.viewer ? (
        <button type="button" onClick={() => show({ project: p, live: true })} aria-label={`View ${p.title} in 3D`} className="absolute right-2 top-2 inline-flex h-11 items-center gap-1.5 rounded-full bg-brand px-3.5 text-sm md:right-3 md:top-3 font-medium text-white shadow-lg transition-colors hover:bg-[#b42318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          <Box className="h-4 w-4" strokeWidth={1.75} /> 3D<span className="hidden md:inline"> view</span>
        </button>
      ) : null}
    </li>
  )
}

/** For clients: always the first tile of the last column. */
function ClientTile() {
  return (
    <li>
      <a href={projectChat} target="_blank" rel="noopener noreferrer" className="group flex flex-col justify-between gap-3 rounded-2xl md:aspect-[4/3] bg-paper-raised p-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand md:p-5">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-paper transition-colors group-hover:bg-brand group-hover:text-white">
          <WhatsAppIcon className="h-5 w-5" />
        </span>
        <span className="block">
          <span className="block font-[family-name:var(--font-display)] text-3xl uppercase leading-none tracking-[-0.01em] text-ink md:text-4xl">
            Your project<span className="text-brand"> here.</span>
          </span>
          <span className="mt-2 block text-xs leading-5 text-ink-2 md:text-sm">Send us your plan or idea. We take on projects too.</span>
        </span>
      </a>
    </li>
  )
}

function Panel({ open, onClose }: { open: Open; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [full, setFull] = useState(false)
  const [copied, setCopied] = useState(false)

  // native modal dialog: focus trap, Esc and focus return come with it
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    document.documentElement.style.overflow = "hidden"
    return () => {
      d.close()
      document.documentElement.style.overflow = ""
    }
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <dialog ref={dialog} aria-label={open.project.title} onCancel={(e) => (e.preventDefault(), onClose())} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent">
      <motion.div aria-hidden onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-black/55" />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%", transition: { duration: 0.3, ease: "easeIn" } }}
        transition={{ duration: 0.55, ease: EASE }}
        className={`absolute inset-y-0 right-0 flex w-full flex-col bg-paper-card shadow-[-24px_0_60px_rgba(0,0,0,.3)] transition-[width] duration-500 motion-reduce:transition-none ${full ? "lg:w-full" : "lg:w-1/2"}`}
      >
        <div className="flex items-center gap-2 border-b border-line p-3 md:px-5">
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{open.project.title}</p>
          <button type="button" onClick={copy} aria-label={copied ? "Link copied" : "Copy link"} title={copied ? "Link copied" : "Copy link"} className={`grid ${BTN}`}>
            {copied ? <Check className="h-4 w-4" strokeWidth={1.75} /> : <Link2 className="h-4 w-4" strokeWidth={1.75} />}
          </button>
          <button type="button" onClick={() => setFull(!full)} aria-label={full ? "Half view" : "Full view"} title={full ? "Half view" : "Full view"} className={`hidden lg:grid ${BTN}`}>
            {full ? <Minimize2 className="h-4 w-4" strokeWidth={1.75} /> : <Maximize2 className="h-4 w-4" strokeWidth={1.75} />}
          </button>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className={`grid ${BTN}`}>
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ProjectView project={open.project} live={open.live} wide={full} />
        </div>
      </motion.div>
    </dialog>
  )
}
