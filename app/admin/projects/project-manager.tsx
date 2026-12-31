"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Box, ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { IMAGE_TYPES, MAX_SHOTS } from "@/lib/project-formats"
import type { ProjectRow } from "@/lib/projects-server"

import { deleteProject, move, prepareUploads, saveProject, setVisible } from "./actions"
import { FilePicker } from "./file-picker"
import { ModelField } from "./model-field"
import { readPicture, send, type NewPicture } from "./upload"

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"
const INPUT = "border-input bg-background w-full rounded-md border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
const TYPES = ["Architecture", "Civil", "Mechanical", "Interior", "Electrical", "Product design"]

export function ProjectManager({ rows, base }: { rows: ProjectRow[]; base: string }) {
  const [editing, setEditing] = useState<ProjectRow | "new" | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <div><Button onClick={() => setEditing("new")}><Plus className="size-4" /> Add project</Button></div>
      {editing ? <ProjectForm key={editing === "new" ? "new" : editing.id} row={editing === "new" ? null : editing} base={base} onDone={() => setEditing(null)} /> : null}
      <ul className="divide-y rounded-xl border">
        {rows.map((r, i) => <Row key={r.id} r={r} base={base} first={i === 0} last={i === rows.length - 1} onEdit={() => setEditing(r)} />)}
        {!rows.length ? <li className="text-muted-foreground p-6 text-sm">No projects added yet. The website shows the built-in house project, which always stays last.</li> : null}
      </ul>
    </div>
  )
}

function Row({ r, base, first, last, onEdit }: { r: ProjectRow; base: string; first: boolean; last: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition()
  const [sure, setSure] = useState(false)
  const run = (fn: () => Promise<void>) => start(() => fn())
  return (
    <li className={`flex flex-wrap items-center gap-4 p-4 ${r.is_visible ? "" : "opacity-50"} ${pending ? "pointer-events-none animate-pulse" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={base + r.shots[0]?.path} alt="" className="bg-muted h-14 w-20 shrink-0 rounded-md object-cover" />
      <div className="min-w-0 flex-1">
        <p className={`${DISPLAY} text-xl leading-none`}>{r.title}</p>
        <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-2 text-xs">
          {r.category} &middot; {r.shots.length} {r.shots.length === 1 ? "picture" : "pictures"}
          {r.model ? <span className="flex items-center gap-1">&middot; <Box className="size-3.5" /> 3D</span> : null}
          {!r.is_visible ? <span>&middot; Hidden</span> : null}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {r.is_visible ? <a href={`/projects/${r.slug}`} target="_blank" aria-label="Open on the website" title="Open on the website" className="hover:bg-muted flex size-9 items-center justify-center rounded-md"><ExternalLink className="size-4" /></a> : null}
        <IconButton label="Move up" disabled={first} onClick={() => run(() => move(r.id, -1))}><ArrowUp className="size-4" /></IconButton>
        <IconButton label="Move down" disabled={last} onClick={() => run(() => move(r.id, 1))}><ArrowDown className="size-4" /></IconButton>
        <IconButton label={r.is_visible ? "Hide" : "Show"} onClick={() => run(() => setVisible(r.id, !r.is_visible))}>{r.is_visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}</IconButton>
        <IconButton label="Edit" onClick={onEdit}><Pencil className="size-4" /></IconButton>
        {sure ? (
          <>
            <Button size="sm" variant="destructive" onClick={() => run(() => deleteProject(r.id))}>Confirm delete</Button>
            <IconButton label="Cancel" onClick={() => setSure(false)}><X className="size-4" /></IconButton>
          </>
        ) : (
          <IconButton label="Delete" danger onClick={() => setSure(true)}><Trash2 className="size-4" /></IconButton>
        )}
      </div>
    </li>
  )
}

function IconButton({ label, children, danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} className={`hover:bg-muted flex size-9 items-center justify-center rounded-md disabled:pointer-events-none disabled:opacity-30 ${danger ? "text-destructive" : ""}`} {...props}>
      {children}
    </button>
  )
}

/** A picture already on the website has a path; a new one still has its file. */
type Shot = { key: string; url: string; title: string; w: number; h: number; path?: string; file?: NewPicture }

function ProjectForm({ row, base, onDone }: { row: ProjectRow | null; base: string; onDone: () => void }) {
  const [shots, setShots] = useState<Shot[]>(() => (row?.shots ?? []).map((s) => ({ ...s, key: s.path, url: base + s.path })))
  const [oldModel, setOldModel] = useState(row?.model ?? null)
  const [model, setModel] = useState<Blob | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const [busy, setBusy] = useState("")
  const [reading, setReading] = useState(false) // a 3D file is still being prepared
  const id = useRef<string | null>(row?.id ?? null)
  const top = useRef<HTMLFormElement>(null)
  const urls = useRef<string[]>([])

  useEffect(() => {
    top.current?.scrollIntoView({ block: "start", behavior: "smooth" })
    const made = urls.current
    return () => made.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const add = (files: NewPicture[]) => {
    const made = files.map((file) => {
      const url = URL.createObjectURL(file.blob)
      urls.current.push(url)
      return { key: url, url, title: "", w: file.w, h: file.h, file }
    })
    setShots((s) => [...s, ...made].slice(0, MAX_SHOTS))
  }

  const pick = async (files: File[]) => {
    setBusy("Preparing pictures…")
    const results = await Promise.allSettled(files.map(readPicture))
    add(results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])))
    const wrong = results.flatMap((r) => (r.status === "rejected" ? [String(r.reason?.message ?? r.reason)] : []))
    if (shots.length + files.length - wrong.length > MAX_SHOTS) wrong.push(`A project can have ${MAX_SHOTS} pictures. The extra ones were left out.`)
    setProblems(wrong)
    setBusy("")
  }

  const swap = (i: number, j: number) => setShots((s) => s.map((x, n) => (n === i ? s[j] : n === j ? s[i] : x)))

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const text = (k: string) => String(form.get(k) ?? "").trim()
    if (!shots.length) return setProblems(["Add at least one picture or a 3D model."])
    setProblems([])
    setBusy("Uploading 0%")
    try {
      const fresh = shots.filter((s) => s.file)
      const sending: { blob: Blob; type: string }[] = fresh.map((s) => s.file!)
      if (model) sending.push({ blob: model, type: "glb" })
      const ready = await prepareUploads(id.current, sending.map((f) => f.type))
      if (!ready.ok) throw new Error(ready.error)
      id.current = ready.id
      const total = sending.reduce((n, f) => n + f.blob.size, 0)
      const sent = sending.map(() => 0)
      await Promise.all(
        sending.map((f, i) =>
          send(ready.files[i].url, f.blob, (n) => {
            sent[i] = Math.min(n, f.blob.size)
            setBusy(`Uploading ${Math.round((sent.reduce((a, b) => a + b, 0) / total) * 100)}%`)
          })
        )
      )
      setBusy("Saving…")
      const paths = new Map(fresh.map((s, i) => [s.key, ready.files[i].path]))
      const done = await saveProject(ready.id, {
        title: text("title"),
        category: text("category"),
        summary: text("summary"),
        software: text("software").split(","),
        facts: text("facts").split("\n").map((l) => ({ label: l.split(":")[0], value: l.split(":").slice(1).join(":") })),
        shots: shots.map((s) => ({ path: s.path ?? paths.get(s.key)!, title: s.title, w: s.w, h: s.h })),
        model: model ? ready.files.at(-1)!.path : oldModel,
        is_visible: form.get("is_visible") === "on",
      })
      if (!done.ok) throw new Error(done.error)
      onDone()
    } catch (err) {
      setProblems([err instanceof Error ? err.message : "Something went wrong. Please try again."])
      setBusy("")
    }
  }

  return (
    <form ref={top} onSubmit={save} className="bg-card flex scroll-mt-4 flex-col gap-6 rounded-xl border p-6">
      <div className="flex items-center justify-between">
        <h2 className={`${DISPLAY} text-2xl`}>{row ? `Edit ${row.title}` : "Add project"}</h2>
        <IconButton label="Close" onClick={onDone}><X className="size-4" /></IconButton>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project name"><input name="title" required maxLength={120} defaultValue={row?.title} className={`${INPUT} h-10`} placeholder="Gear box assembly" /></Field>
        <Field label="Type (choose one or write your own)">
          <input name="category" required maxLength={40} list="project-types" defaultValue={row?.category} className={`${INPUT} h-10`} placeholder="Mechanical" />
          <datalist id="project-types">{TYPES.map((t) => <option key={t} value={t} />)}</datalist>
        </Field>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <div className="flex flex-col gap-3">
          <span className="text-sm font-medium">Pictures and GIFs</span>
          <FilePicker accept={IMAGE_TYPES.map((t) => `.${t}`).join(",")} multiple disabled={!!busy || shots.length >= MAX_SHOTS} onFiles={pick} title="Drop pictures here" hint={`JPG, PNG, WebP or GIF, up to ${MAX_SHOTS}. Any size of picture is made smaller for you. GIF up to 15 MB.`} />
          {shots.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shots.map((s, i) => (
                <li key={s.key} className="flex flex-col gap-1.5">
                  <div className="bg-muted relative overflow-hidden rounded-lg border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.url} alt="" className="aspect-[4/3] w-full object-cover" />
                    {i === 0 ? <span className="bg-primary text-primary-foreground absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium">Cover</span> : null}
                  </div>
                  <input aria-label={`Name of picture ${i + 1}`} value={s.title} maxLength={80} onChange={(e) => setShots((all) => all.map((x) => (x.key === s.key ? { ...x, title: e.target.value } : x)))} className={`${INPUT} h-8 text-xs`} placeholder="Name (optional)" />
                  <div className="flex justify-between">
                    <IconButton label="Move earlier" disabled={i === 0} onClick={() => swap(i, i - 1)}><ArrowLeft className="size-4" /></IconButton>
                    <IconButton label="Remove picture" danger onClick={() => setShots((all) => all.filter((x) => x.key !== s.key))}><Trash2 className="size-4" /></IconButton>
                    <IconButton label="Move later" disabled={i === shots.length - 1} onClick={() => swap(i, i + 1)}><ArrowRight className="size-4" /></IconButton>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          <ModelField
            has={!!oldModel}
            onBusy={setReading}
            onModel={setModel}
            onPicture={(p, first) => {
              // the first look at a new model becomes the cover only when there is no picture yet
              if (!first || !shots.length) add([p])
            }}
          />
          {oldModel && !model ? (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              <Box className="size-4" /> This project has a 3D model.
              <Button type="button" size="sm" variant="outline" onClick={() => setOldModel(null)}>Remove it</Button>
            </p>
          ) : null}
        </div>
      </div>

      <Field label="About the project (optional)"><textarea name="summary" rows={3} maxLength={2000} defaultValue={row?.summary} className={`${INPUT} py-2`} placeholder="What it is, and what was modelled." /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Details (optional), one on each line"><textarea name="facts" rows={4} defaultValue={row?.facts.map((f) => `${f.label}: ${f.value}`).join("\n")} className={`${INPUT} py-2`} placeholder={"Parts: 24\nMaterial: Cast iron"} /></Field>
        <Field label="Made with (optional), separated by commas"><input name="software" defaultValue={row?.software.join(", ")} className={`${INPUT} h-10`} placeholder="SOLIDWORKS" /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_visible" defaultChecked={row?.is_visible ?? true} className="size-4" /> Show on the website</label>

      {problems.length ? <ul role="alert" className="text-destructive flex flex-col gap-1 text-sm">{problems.map((p) => <li key={p}>{p}</li>)}</ul> : null}
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={!!busy || reading}>{busy || (reading ? "Preparing 3D…" : "Save")}</Button>
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1.5 text-sm font-medium">{label}{children}</label>
}
