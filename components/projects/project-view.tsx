"use client"

import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Box, Images } from "lucide-react"
import { shotSrc, type Project } from "@/lib/projects"

// the 3D code is only downloaded when someone opens a 3D view
const ModelViewer = dynamic(() => import("./model-viewer"), { ssr: false })

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"

/** Picture or live 3D view with the project's details. wide = picture beside the details, otherwise above them. */
export function ProjectView({ project: p, live: startLive = false, wide = false, heading: H = "h2" }: { project: Project; live?: boolean; wide?: boolean; heading?: "h1" | "h2" }) {
  const [i, setI] = useState(0)
  const [live, setLive] = useState(startLive)
  const stage = useRef<HTMLDivElement>(null)
  const shot = p.shots[i]
  return (
    <div className={wide ? "lg:grid lg:h-full lg:grid-cols-[minmax(0,1fr)_380px]" : ""}>
      <div className={`flex min-w-0 flex-col ${wide ? "lg:min-h-0" : ""}`}>
        <div ref={stage} className={`relative w-full scroll-mt-32 overflow-hidden bg-paper-raised ${wide ? "h-[68dvh] lg:h-auto lg:min-h-0 lg:flex-1" : live ? "h-[78dvh]" : "h-[52dvh]"}`}>
          {live && p.viewer ? (
            <iframe src={p.viewer} title={`${p.title}, live 3D view`} allow="fullscreen" className="absolute inset-0 h-full w-full border-0" />
          ) : live && p.model ? (
            <ModelViewer src={p.model} title={p.title} />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={shotSrc(p, shot)} alt={`${p.title}: ${shot.title}`} className="absolute inset-0 h-full w-full object-contain" />
          )}
        </div>
        <div className="flex shrink-0 gap-2 overflow-x-auto border-y border-line p-3">
          {p.shots.map((s, n) => (
            <button
              key={s.file}
              type="button"
              onClick={() => (setI(n), setLive(false))}
              aria-label={`Show ${s.title}`}
              aria-pressed={!live && n === i}
              className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-line opacity-70 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-brand"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shotSrc(p, s)} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
      <div className={`p-5 md:p-7 ${wide ? "lg:overflow-y-auto lg:border-l lg:border-line" : ""}`}>
        <p className="text-xs uppercase tracking-wide text-ink-3">{p.category}</p>
        <H className={`${DISPLAY} mt-2 text-4xl leading-none text-ink`}>
          {p.title}
          <span className="text-brand">.</span>
        </H>
        {p.summary ? <p className="mt-4 max-w-[60ch] whitespace-pre-line text-base leading-7 text-ink-2">{p.summary}</p> : null}
        <div className="mt-6 flex flex-wrap gap-2">
          {p.viewer || p.model ? (
            <button type="button" onClick={() => (setLive(!live), stage.current?.scrollIntoView({ block: "nearest" }))} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-medium text-white transition-colors hover:bg-brand/90">
              {live ? <Images className="h-4 w-4" strokeWidth={1.75} /> : <Box className="h-4 w-4" strokeWidth={1.75} />}
              {live ? "Back to pictures" : p.viewer ? "Walk through in 3D" : "View in 3D"}
            </button>
          ) : null}
          <Link href="/enquiry" className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-ink transition-colors hover:bg-paper-raised">
            Learn to make this
          </Link>
        </div>
        <dl className="mt-7 border-t border-line text-sm">
          {[...p.facts, ...(p.software?.length ? [{ label: "Made with", value: p.software.join(", ") }] : [])].map((f) => (
            <div key={f.label} className="flex justify-between gap-6 border-b border-line py-3">
              <dt className="text-ink-3">{f.label}</dt>
              <dd className="text-right font-medium text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
        {p.note ? <p className="mt-4 text-xs leading-5 text-ink-3">{p.note}</p> : null}
      </div>
    </div>
  )
}
