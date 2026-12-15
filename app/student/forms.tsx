"use client"

import { useActionState, useEffect, useRef, useState, useTransition } from "react"
import { useFormStatus } from "react-dom"
import { Camera, Eye, EyeOff, Plus } from "lucide-react"

import { addSkill, cancelCourse, firstTime, login, saveDetails, setPin, uploadPhoto, type Msg } from "./actions"
import { WhatsAppIcon } from "@/components/icons/whatsapp"

const INPUT =
  "mt-1.5 block w-full rounded-lg border border-line bg-paper-card px-3.5 py-3 text-base text-ink outline-none transition-colors placeholder:text-ink-3 focus:border-ink"
const LABEL = "block text-sm font-medium text-ink"
const WA = "918638270013"
const waHref = (text: string) => `https://wa.me/${WA}?text=${encodeURIComponent(text)}`

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} className="inline-flex h-11 items-center rounded-full bg-brand px-6 text-sm font-medium text-white transition-colors hover:bg-[#b42318] disabled:opacity-60">
      {pending ? "Please wait" : children}
    </button>
  )
}

function Note({ msg }: { msg: Msg }) {
  if (msg?.error) return <p role="alert" className="text-sm text-brand-deep">{msg.error}</p>
  if (msg?.ok) return <p role="status" className="text-sm text-ink-2">{msg.ok}</p>
  return null
}

function WhatsAppButton({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <a href={waHref(text)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-6 text-sm font-medium text-[#111] transition-colors hover:bg-[#1fb955]">
      <WhatsAppIcon className="h-4 w-4" strokeWidth={1.75} /> {children}
    </a>
  )
}

const PIN_PROPS = { inputMode: "numeric", pattern: "\\d{4}", maxLength: 4, autoComplete: "off", required: true } as const

function PinInput({ name }: { name: string }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative block">
      <input name={name} type={show ? "text" : "password"} {...PIN_PROPS} className={`${INPUT} pr-12`} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide PIN" : "Show PIN"}
        className="absolute right-2 top-1/2 mt-0.75 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-md text-ink-3 transition-colors hover:text-ink"
      >
        {show ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
      </button>
    </span>
  )
}

export function LoginPanel({ onDone, bare = false }: { onDone?: () => void; bare?: boolean }) {
  const [tab, setTab] = useState<"login" | "first" | "forgot">("login")
  const [msg, loginAction] = useActionState(login, null)
  useEffect(() => {
    if (msg?.ok) onDone?.()
  }, [msg, onDone])
  const [first, firstAction] = useActionState(firstTime, null)

  return (
    <div className={bare ? "" : "rounded-2xl border border-line bg-paper-card p-6 sm:p-8"}>
      <div role="tablist" className="flex gap-1 rounded-full border border-line p-1 text-sm">
        {([["login", "Log in"], ["first", "New here"], ["forgot", "Forgot PIN"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="flex-1 whitespace-nowrap rounded-full px-2 py-2 text-ink-2 transition-colors aria-selected:bg-ink aria-selected:text-paper">
            {l}
          </button>
        ))}
      </div>

      {tab === "login" && (
        <form action={loginAction} className="mt-6 space-y-4">
          {onDone && <input type="hidden" name="stay" value="1" />}
          <label className={LABEL}>
            Phone number
            <span className="relative block"><span aria-hidden className="pointer-events-none absolute left-3.5 top-[calc(0.375rem+0.8rem)] text-base text-ink-3">+91</span><input name="phone" type="tel" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number starting with 6, 7, 8 or 9" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(-10) }} autoComplete="tel-national" placeholder="98765 43210" required className={`${INPUT} pl-12`} /></span>
          </label>
          <label className={LABEL}>
            4-digit PIN
            <PinInput name="pin" />
          </label>
          <Note msg={msg} />
          <Submit>Log in</Submit>
        </form>
      )}

      {tab === "first" && (
        <div className="mt-6 space-y-4">
          {first?.code ? (
            <>
              <p className="text-sm leading-6 text-ink-2">
                Tap the button and press Send in WhatsApp, from this same number. We reply with a link to set your PIN. Code: CDG {first.code}
              </p>
              <WhatsAppButton text={`Verify CDG ${first.code}`}>Verify on WhatsApp</WhatsAppButton>
            </>
          ) : (
            <form action={firstAction} className="space-y-4">
              <p className="text-sm leading-6 text-ink-2">We check your number on WhatsApp. No password to remember, just a 4-digit PIN you choose.</p>
              <label className={LABEL}>
                Your WhatsApp number
                <span className="relative block"><span aria-hidden className="pointer-events-none absolute left-3.5 top-[calc(0.375rem+0.8rem)] text-base text-ink-3">+91</span><input name="phone" type="tel" inputMode="numeric" maxLength={10} pattern="[6-9][0-9]{9}" title="10-digit Indian mobile number starting with 6, 7, 8 or 9" onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(-10) }} autoComplete="tel-national" placeholder="98765 43210" required className={`${INPUT} pl-12`} /></span>
              </label>
              <Note msg={first} />
              <Submit>Continue</Submit>
            </form>
          )}
        </div>
      )}

      {tab === "forgot" && (
        <div className="mt-6 space-y-4">
          <p className="text-sm leading-6 text-ink-2">
            Send &quot;Reset my PIN&quot; to +91 86382 70013 from your registered number. We reply in a few seconds with a link to set a new PIN.
          </p>
          <WhatsAppButton text="Reset my PIN">Reset on WhatsApp</WhatsAppButton>
        </div>
      )}
    </div>
  )
}

export function PinForm({ token }: { token: string }) {
  const [msg, action] = useActionState(setPin.bind(null, token), null)
  return (
    <form action={action} className="space-y-4 rounded-2xl border border-line bg-paper-card p-6 sm:p-8">
      <label className={LABEL}>
        New 4-digit PIN
        <PinInput name="pin" />
      </label>
      <label className={LABEL}>
        Type it again
        <PinInput name="pin2" />
      </label>
      <Note msg={msg} />
      <Submit>Save PIN</Submit>
    </form>
  )
}

type Details = { name: string; email: string | null; course: string | null; qualification: string | null; skills: string | null }

export function DetailsForm({ s }: { s: Details }) {
  const [msg, action] = useActionState(saveDetails, null)
  const row = (name: keyof Details, label: string, type = "text") => (
    <label className={LABEL}>
      {label}
      <input name={name} type={type} defaultValue={s[name] ?? ""} className={INPUT} />
    </label>
  )
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {row("name", "Name")}
      {row("email", "Email", "email")}
      {row("course", "Course")}
      {row("qualification", "Qualification")}
      <label className={`${LABEL} sm:col-span-2`}>
        Skills
        <textarea name="skills" rows={3} defaultValue={s.skills ?? ""} placeholder="AutoCAD, Revit, 3ds Max" className={INPUT} />
      </label>
      <div className="flex items-center gap-4 sm:col-span-2">
        <Submit>Save details</Submit>
        <Note msg={msg} />
      </div>
    </form>
  )
}

/** Shrinks any picked image to a ~600px JPEG in the browser, so uploads stay small on mobile data. */
async function toPhoto(file: File): Promise<Blob> {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, 600 / Math.max(img.width, img.height))
  const c = document.createElement("canvas")
  c.width = Math.round(img.width * scale)
  c.height = Math.round(img.height * scale)
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("resize"))), "image/webp", 0.92))
  // browsers that can't make WebP (older Safari) hand back PNG; the server converts it
}

export function PhotoCard({ url, initials, id }: { url: string | null; initials: string; id: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [state, send] = useActionState(uploadPhoto, {})
  const [busy, start] = useTransition()
  const [preview, setPreview] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const shown = preview ?? url

  async function pick(f: File | undefined) {
    if (!f) return
    setErr(null)
    try {
      const blob = await toPhoto(f)
      setPreview(URL.createObjectURL(blob))
      const fd = new FormData()
      fd.set("photo", new File([blob], "photo", { type: blob.type }))
      start(() => send(fd))
    } catch {
      setErr("Could not read that photo. Try another one.")
    }
  }

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="group relative grid aspect-[4/5] w-full place-items-center overflow-hidden bg-ink text-paper shadow-sm"
        aria-label={shown ? "Change photo" : "Add photo"}
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <span className="font-[family-name:var(--font-display)] text-[96px] leading-none">{initials}</span>
        )}
        <span className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-lg bg-black/60 px-3 py-2 text-xs text-white">
          <span className="font-mono">{id}</span>
          <span className="flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" strokeWidth={1.75} />
            {busy ? "Saving" : shown ? "Change" : "Add photo"}
          </span>
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {(err || state.error) && <p className="mt-2 text-sm text-brand">{err || state.error}</p>}
    </div>
  )
}

const COMMON_SKILLS = ["AutoCAD", "Revit", "SketchUp", "3ds Max", "SolidWorks", "CATIA", "Fusion 360", "STAAD Pro", "ETABS", "Photoshop"]

/** Type a skill and press Enter, or tap a suggestion chip. */
export function SkillAdder({ have }: { have: string[] }) {
  const [text, setText] = useState("")
  const [busy, start] = useTransition()
  const lower = have.map((h) => h.toLowerCase())
  const add = (s: string) => {
    if (!s.trim()) return
    start(async () => {
      await addSkill(s)
      setText("")
    })
  }
  return (
    <div className="mt-3 space-y-3">
      <form onSubmit={(e) => { e.preventDefault(); add(text) }} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value.replace(/[^\p{L}\p{N} +.#&/()-]/gu, "").replace(/\s{2,}/g, " ").trimStart())}
          maxLength={40}
          placeholder="Add a skill"
          className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-paper px-3 text-sm text-ink placeholder:text-ink-3 focus:border-ink/40 focus:outline-none"
        />
        <button disabled={busy || !text.trim()} className="inline-flex h-9 items-center gap-1 rounded-lg bg-ink px-3 text-sm font-medium text-paper disabled:opacity-40">
          <Plus className="h-3.5 w-3.5" strokeWidth={2} /> Add
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {COMMON_SKILLS.filter((c) => !lower.includes(c.toLowerCase())).map((c) => (
          <button
            key={c}
            type="button"
            disabled={busy}
            onClick={() => add(c)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-3 py-1 text-sm text-ink-3 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-40"
          >
            <Plus className="h-3 w-3" strokeWidth={2} /> {c}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Two-step cancel: first tap turns the button red, second tap cancels. */
export function CancelCourse({ id }: { id: string }) {
  const [sure, setSure] = useState(false)
  const [busy, start] = useTransition()
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 4000)
    return () => clearTimeout(t)
  }, [sure])
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => (sure ? start(() => cancelCourse(id)) : setSure(true))}
      className={`h-7 shrink-0 rounded-md px-2.5 text-xs font-medium transition-colors disabled:opacity-50 ${sure ? "bg-brand text-white" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}
    >
      {busy ? "Cancelling" : sure ? "Tap again to cancel" : "Cancel"}
    </button>
  )
}
