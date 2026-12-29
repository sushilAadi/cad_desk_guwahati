"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import type { University } from "@/lib/universities"

const BTN = "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-ink transition-colors hover:bg-paper-raised"
const EASE = [0.22, 1, 0.36, 1] as const

/** Appreciation letter in a panel that slides in from the right. Mount inside AnimatePresence. */
export function LetterDrawer({ list, id, onSelect, onClose }: { list: University[]; id: string; onSelect: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const i = list.findIndex((u) => u.id === id)
  const u = list[i]
  const step = (d: number) => onSelect(list[(i + d + list.length) % list.length].id)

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

  return (
    <dialog
      ref={dialog}
      aria-label={`Letter of appreciation from ${u.name}`}
      onCancel={(e) => (e.preventDefault(), onClose())}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1)
        if (e.key === "ArrowRight") step(1)
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 text-ink backdrop:bg-transparent"
    >
      <motion.div aria-hidden onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0 bg-black/55" />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%", transition: { duration: 0.3, ease: "easeIn" } }}
        transition={{ duration: 0.55, ease: EASE }}
        className="absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col bg-paper-card shadow-[-24px_0_60px_rgba(0,0,0,.3)]"
      >
        <div className="flex items-start gap-3 border-b border-line p-4 md:p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u.logo} alt="" className={`h-14 w-14 shrink-0 object-contain ${u.dark ? "rounded-full bg-[#1a2a4a] p-1" : "rounded-md bg-white p-0.5"}`} />
          <div className="min-w-0 flex-1">
            <p className="font-[family-name:var(--font-display)] text-2xl uppercase leading-tight">{u.name}</p>
            <p className="mt-1 text-xs text-ink-3">{u.place} · Letter of appreciation</p>
          </div>
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className={BTN}>
            <X className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
        {/* key: a new letter starts at the top, unzoomed */}
        <Letter key={u.id} src={u.letter!} name={u.name} />
        <div className="flex items-center justify-between gap-3 border-t border-line p-3 md:px-5">
          <button type="button" onClick={() => step(-1)} aria-label="Previous letter" className={BTN}>
            <ChevronLeft className="h-5 w-5" strokeWidth={1.75} />
          </button>
          <p className="text-center text-xs text-ink-3">
            {i + 1} of {list.length}
            <span className="hidden md:inline"> · move the mouse over the letter to zoom</span>
          </p>
          <button type="button" onClick={() => step(1)} aria-label="Next letter" className={BTN}>
            <ChevronRight className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>
      </motion.div>
    </dialog>
  )
}

/** Mouse over the letter magnifies the spot under the cursor. Touch scrolls and pinches as usual. */
function Letter({ src, name }: { src: string; name: string }) {
  const [zoom, setZoom] = useState<string | null>(null) // transform-origin while zoomed
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-paper-raised p-4 md:p-6">
      <div
        className="cursor-zoom-in overflow-hidden rounded-lg border border-line bg-white"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return
          const r = e.currentTarget.getBoundingClientRect()
          setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
        }}
        onPointerLeave={() => setZoom(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`Letter of appreciation from ${name}`}
          className="block h-auto w-full transition-transform duration-200 ease-out"
          style={zoom ? { transform: "scale(1.35)", transformOrigin: zoom } : undefined}
        />
      </div>
    </motion.div>
  )
}
