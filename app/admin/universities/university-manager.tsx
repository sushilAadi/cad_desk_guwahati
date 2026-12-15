"use client"

import { useActionState, useEffect, useState, useTransition } from "react"
import { ArrowDown, ArrowUp, Eye, EyeOff, FileText, Pencil, Plus, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { UniversityRow } from "@/lib/universities"

import { deleteUniversity, move, saveUniversity, setVisible, type SaveResult } from "./actions"

const DISPLAY = "font-[family-name:var(--font-display)] uppercase tracking-[-0.01em]"
const INPUT = "border-input bg-background h-10 w-full rounded-md border px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function UniversityManager({ rows }: { rows: UniversityRow[] }) {
  const [editing, setEditing] = useState<UniversityRow | "new" | null>(null)

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-4" /> Add university
        </Button>
      </div>

      {editing ? <UniversityForm key={editing === "new" ? "new" : editing.id} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} /> : null}

      <ul className="divide-y rounded-xl border">
        {rows.map((r, i) => (
          <Row key={r.id} r={r} first={i === 0} last={i === rows.length - 1} onEdit={() => setEditing(r)} />
        ))}
        {!rows.length ? <li className="text-muted-foreground p-6 text-sm">No universities yet. The home page is showing the built-in list.</li> : null}
      </ul>
    </div>
  )
}

function Row({ r, first, last, onEdit }: { r: UniversityRow; first: boolean; last: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const run = (fn: () => Promise<void>) => start(() => fn())

  return (
    <li className={`flex flex-wrap items-center gap-4 p-4 ${r.is_visible ? "" : "opacity-50"} ${pending ? "pointer-events-none animate-pulse" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.logo_url ?? ""} alt="" className={`size-14 shrink-0 object-contain ${r.logo_dark ? "rounded-full bg-[#1a2a4a] p-1" : "bg-white"}`} />
      <div className="min-w-0 flex-1">
        <p className={`${DISPLAY} text-xl leading-none`}>{r.short}</p>
        <p className="text-muted-foreground mt-1 truncate text-sm">{r.name} &middot; {r.place}</p>
        <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
          <FileText className="size-3.5" /> {r.letter_url ? "Letter added" : "No letter yet"}
          {!r.is_visible ? <span className="ml-2">&middot; Hidden</span> : null}
        </p>
      </div>
      <div className="flex items-center gap-1">
        <IconButton label="Move up" disabled={first} onClick={() => run(() => move(r.id, -1))}><ArrowUp className="size-4" /></IconButton>
        <IconButton label="Move down" disabled={last} onClick={() => run(() => move(r.id, 1))}><ArrowDown className="size-4" /></IconButton>
        <IconButton label={r.is_visible ? "Hide" : "Show"} onClick={() => run(() => setVisible(r.id, !r.is_visible))}>
          {r.is_visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </IconButton>
        <IconButton label="Edit" onClick={onEdit}><Pencil className="size-4" /></IconButton>
        {confirmDelete ? (
          <>
            <Button size="sm" variant="destructive" onClick={() => run(() => deleteUniversity(r.id))}>Confirm delete</Button>
            <IconButton label="Cancel" onClick={() => setConfirmDelete(false)}><X className="size-4" /></IconButton>
          </>
        ) : (
          <IconButton label="Delete" onClick={() => setConfirmDelete(true)} danger><Trash2 className="size-4" /></IconButton>
        )}
      </div>
    </li>
  )
}

function IconButton({ label, children, danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`hover:bg-muted flex size-9 items-center justify-center rounded-md disabled:pointer-events-none disabled:opacity-30 ${danger ? "text-destructive" : ""}`}
      {...props}
    >
      {children}
    </button>
  )
}

function UniversityForm({ row, onDone }: { row: UniversityRow | null; onDone: () => void }) {
  const [state, action, pending] = useActionState<SaveResult | null, FormData>(saveUniversity, null)
  const [logoPreview, setLogoPreview] = useState(row?.logo_url ?? null)
  const [letterPreview, setLetterPreview] = useState(row?.letter_url ?? null)
  const [dark, setDark] = useState(row?.logo_dark ?? false)

  useEffect(() => {
    if (state?.ok) onDone()
  }, [state, onDone])

  const preview = (set: (u: string | null) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    set(f ? URL.createObjectURL(f) : null)
  }

  return (
    <form action={action} className="bg-card flex flex-col gap-5 rounded-xl border p-6">
      <div className="flex items-center justify-between">
        <h2 className={`${DISPLAY} text-2xl`}>{row ? `Edit ${row.short}` : "Add university"}</h2>
        <IconButton label="Close" onClick={onDone}><X className="size-4" /></IconButton>
      </div>
      {row ? <input type="hidden" name="originalId" value={row.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <input name="name" required defaultValue={row?.name} className={INPUT} placeholder="Indian Institute of Technology Guwahati" />
        </Field>
        <Field label="Short name (shown under the logo)">
          <input name="short" required defaultValue={row?.short} className={INPUT} placeholder="IIT Guwahati" />
        </Field>
        <Field label="City">
          <input name="place" defaultValue={row?.place} className={INPUT} placeholder="Guwahati" />
        </Field>
        <Field label="Code (used in the letter link, can't change later)">
          <input name="id" required={!row} disabled={!!row} defaultValue={row?.id} pattern="[a-z0-9-]+" className={INPUT} placeholder="iitg" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={row ? "Logo (upload to replace)" : "Logo"}>
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logoPreview ? <img src={logoPreview} alt="" className={`size-20 object-contain ${dark ? "rounded-full bg-[#1a2a4a] p-1.5" : "bg-white"}`} /> : null}
            <input type="file" name="logo" accept="image/*" required={!row} onChange={preview(setLogoPreview)} className="text-sm" />
          </div>
        </Field>
        <Field label="Appreciation letter (optional)">
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {letterPreview ? <img src={letterPreview} alt="" className="h-24 w-auto border object-contain" /> : null}
            <input type="file" name="letter" accept="image/*" onChange={preview(setLetterPreview)} className="text-sm" />
          </div>
        </Field>
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Check name="logo_dark" checked={dark} onChange={setDark}>Logo is white (show it on a navy circle)</Check>
        <Check name="is_visible" defaultChecked={row?.is_visible ?? true}>Show on the home page</Check>
        {row?.letter_url ? <Check name="remove_letter">Remove the current letter</Check> : null}
      </div>

      {state && !state.ok ? <p className="text-destructive text-sm">{state.error}</p> : null}

      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving and optimising images…" : "Save"}</Button>
        <Button type="button" variant="outline" onClick={onDone}>Cancel</Button>
      </div>
      <p className="text-muted-foreground text-xs">Any image type works, up to 4 MB. Logos are saved as lossless WebP, letters as high-quality WebP.</p>
    </form>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}

function Check({ name, children, checked, defaultChecked, onChange }: { name: string; children: React.ReactNode; checked?: boolean; defaultChecked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="checkbox"
        name={name}
        {...(checked !== undefined ? { checked, onChange: (e) => onChange?.(e.target.checked) } : { defaultChecked })}
        className="size-4"
      />
      {children}
    </label>
  )
}
