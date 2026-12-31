"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "motion/react"
import { Check, Link2, Maximize2, Minimize2, X } from "lucide-react"
import { PROJECTS, shotSrc, type Project } from "@/lib/projects"
import { ProjectView } from "./project-view"

const BTN = "h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper-raised"
const EASE = [0.22, 1, 0.36, 1] as const
const CATEGORIES = [...new Set(PROJECTS.map((p) => p.category))]
type Open = { project: Project; shot: number }

// one picture from each project in turn, so projects are mixed on the wall
const TILES: Open[] = Array.from({ length: Math.max(0, ...PROJECTS.map((p) => p.shots.length)) }, (_, shot) => PROJECTS.filter((p) => p.shots[shot]).map((project) => ({ project, shot }))).flat()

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
      <ul className="columns-2 gap-3 md:gap-4 lg:columns-3 xl:columns-4">
        {TILES.filter((t) => !cat || t.project.category === cat).map((t, n) => {
          const s = t.project.shots[t.shot]
          return (
            <li key={`${t.project.slug}/${s.file}`} className="mb-3 break-inside-avoid md:mb-4">
              <Link
                href={`/projects/${t.project.slug}`}
                prefetch={false}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return // new tab: the project's own page
                  e.preventDefault()
                  show(t)
                }}
                className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className="relative block overflow-hidden rounded-2xl bg-paper-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shotSrc(t.project, s)} width={s.w} height={s.h} alt={`${t.project.title}: ${s.title}`} loading={n < 4 ? "eager" : "lazy"} className="block h-auto w-full transition-[filter] duration-300 group-hover:brightness-75" />
                  <span aria-hidden className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-brand text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Maximize2 className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                </span>
                <span className="block px-1 pt-2 text-sm font-medium text-ink">{s.title}</span>
                <span className="block px-1 text-xs text-ink-3">{t.project.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      <AnimatePresence>{open ? <Panel key={open.project.slug} open={open} onClose={() => window.history.back()} /> : null}</AnimatePresence>
    </>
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
          <ProjectView project={open.project} start={open.shot} wide={full} />
        </div>
      </motion.div>
    </dialog>
  )
}
