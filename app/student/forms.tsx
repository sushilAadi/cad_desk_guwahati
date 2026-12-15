"use client"

import { useActionState, useEffect, useRef, useState, useTransition } from "react"
import { useFormStatus } from "react-dom"
import { ArrowRight, BriefcaseBusiness, Camera, Eye, EyeOff, GraduationCap, Move, Phone, Plus, Star, X } from "lucide-react"
import { Card, type HireCard } from "@/app/hire/cards"

import { addSkill, ask, cancelCourse, deleteMyAccount, leaveJob, firstTime, login, saveDetails, saveReview, setPin, uploadPhoto, type Msg } from "./actions"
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

const GREEN_BTN =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 text-sm font-medium text-[#0b1a10] transition-colors hover:bg-[#1fb955] disabled:opacity-60"
const FIELD =
  "mt-2 flex h-14 items-center rounded-xl border border-line bg-paper transition-colors focus-within:border-[#25d366]"

function LoginSubmit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <button disabled={pending} className={GREEN_BTN}>
      {pending ? "Please wait" : <>{children} <ArrowRight className="size-4" strokeWidth={2} /></>}
    </button>
  )
}

/** +91 box, divider, 10-digit number, phone icon. */
function PhoneField({ label }: { label: string }) {
  return (
    <label className={LABEL}>
      {label}
      <span className={FIELD}>
        <span aria-hidden className="flex h-full items-center border-r border-line px-4 text-base text-ink">+91</span>
        <input
          name="phone"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          pattern="[6-9][0-9]{9}"
          title="10-digit Indian mobile number starting with 6, 7, 8 or 9"
          onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "").slice(-10) }}
          autoComplete="tel-national"
          placeholder="99999 00000"
          required
          className="h-full min-w-0 flex-1 bg-transparent px-4 text-base text-ink outline-none placeholder:text-ink-3"
        />
        <Phone aria-hidden className="mr-4 size-5 text-ink-3" strokeWidth={1.75} />
      </span>
    </label>
  )
}

function PinField() {
  const [show, setShow] = useState(false)
  return (
    <label className={LABEL}>
      4-digit PIN
      <span className={FIELD}>
        <input
          name="pin"
          type={show ? "text" : "password"}
          {...PIN_PROPS}
          placeholder="••••"
          className="h-full min-w-0 flex-1 bg-transparent px-4 text-base tracking-[0.4em] text-ink outline-none placeholder:text-ink-3"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide PIN" : "Show PIN"}
          className="mr-2 grid size-10 place-items-center rounded-lg text-ink-3 transition-colors hover:text-ink"
        >
          {show ? <EyeOff className="size-5" strokeWidth={1.75} /> : <Eye className="size-5" strokeWidth={1.75} />}
        </button>
      </span>
    </label>
  )
}

function WhatsAppWide({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <a href={waHref(text)} target="_blank" rel="noopener noreferrer" className={GREEN_BTN}>
      <WhatsAppIcon className="size-4" strokeWidth={1.75} /> {children} <ArrowRight className="size-4" strokeWidth={2} />
    </a>
  )
}

const SUBTITLE = {
  login: "Access your account to continue",
  first: "Make your login on WhatsApp in a minute",
  forgot: "Set a new PIN on WhatsApp",
} as const

export function LoginPanel({ onDone, onClose, bare = false }: { onDone?: () => void; onClose?: () => void; bare?: boolean }) {
  const [tab, setTab] = useState<"login" | "first" | "forgot">("login")
  const [msg, loginAction] = useActionState(login, null)
  useEffect(() => {
    if (msg?.ok) onDone?.()
  }, [msg, onDone])
  const [first, firstAction] = useActionState(firstTime, null)

  return (
    <div className={`relative overflow-hidden ${bare ? "" : "rounded-2xl border border-line bg-paper-card"} p-6 sm:p-8`}>
      {/* soft green light in the bottom right corner */}
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-28 size-72 rounded-full bg-[#25d366]/15 blur-3xl" />

      <div className="relative">
        <div className="flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#22c55e] to-[#15803d] text-white shadow-sm">
            <GraduationCap className="size-7" strokeWidth={1.75} />
          </span>
          <div className="min-w-0 flex-1 border-l border-line pl-4">
            <h2 className="text-2xl font-semibold leading-tight text-ink">Student login</h2>
            <p className="mt-1 text-sm text-ink-2 sm:text-base">{SUBTITLE[tab]}</p>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-lg text-ink-3 transition-colors hover:text-ink">
              <X className="size-6" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div role="tablist" className="mt-7 grid grid-cols-2 gap-1 rounded-full border border-line bg-paper p-1 text-sm sm:text-base">
          {([["login", "Log in"], ["first", "New here?"]] as const).map(([k, l]) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k || (k === "login" && tab === "forgot")}
              onClick={() => setTab(k)}
              className="whitespace-nowrap rounded-full px-2 py-2.5 text-ink-2 transition-colors hover:text-ink aria-selected:bg-white aria-selected:font-semibold aria-selected:text-[#111]"
            >
              {l}
            </button>
          ))}
        </div>

        {tab === "login" && (
          <form action={loginAction} className="mt-6 space-y-5">
            {onDone && <input type="hidden" name="stay" value="1" />}
            <PhoneField label="Phone number" />
            <PinField />
            <Note msg={msg} />
            <div className="pt-2">
              <LoginSubmit>Log in</LoginSubmit>
            </div>
            <p className="text-sm leading-6 text-ink-2">
              Forgot your PIN?{" "}
              <button type="button" onClick={() => setTab("forgot")} className="font-medium text-ink underline underline-offset-4 transition-colors hover:text-[#25d366]">
                Reset it on WhatsApp
              </button>
            </p>
          </form>
        )}

        {tab === "first" && (
          <div className="mt-6 space-y-5">
            {first?.code ? (
              <>
                <p className="text-sm leading-6 text-ink-2">
                  Tap the button and press Send in WhatsApp, from this same number. We reply with a link to set your PIN.
                </p>
                <p className="flex flex-wrap items-center gap-2 text-sm text-ink-3">
                  Your code
                  <span className="rounded-full border border-[#25d366]/30 bg-[#25d366]/10 px-3 py-1 font-mono font-medium tracking-wide text-[#25d366]">CDG {first.code}</span>
                </p>
                <WhatsAppWide text={`Verify CDG ${first.code}`}>Verify on WhatsApp</WhatsAppWide>
              </>
            ) : (
              <form action={firstAction} className="space-y-5">
                <p className="text-sm leading-6 text-ink-2">We check your number on WhatsApp. No password to remember, just a 4-digit PIN you choose.</p>
                <PhoneField label="Your WhatsApp number" />
                <Note msg={first} />
                <div className="pt-2">
                  <LoginSubmit>Continue</LoginSubmit>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === "forgot" && (
          <div className="mt-6 space-y-5">
            <p className="text-sm leading-6 text-ink-2">
              Send &quot;Reset my PIN&quot; to +91 86382 70013 from your registered number. We reply in a few seconds with a link to set a new PIN.
            </p>
            <WhatsAppWide text="Reset my PIN">Reset on WhatsApp</WhatsAppWide>
            <p className="text-sm leading-6 text-ink-2">
              Remember your PIN?{" "}
              <button type="button" onClick={() => setTab("login")} className="font-medium text-ink underline underline-offset-4 transition-colors hover:text-[#25d366]">
                Back to log in
              </button>
            </p>
          </div>
        )}
      </div>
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
const OUT = 600 // saved photo, px (square, like the card)

/** Pick or re-frame the photo: drag to move, slider to zoom, Save crops a square WebP in the browser. */
function PhotoEditor({ src, onCancel, onSave }: { src: Blob; onCancel: () => void; onSave: (b: Blob) => void }) {
  const [img, setImg] = useState<ImageBitmap | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0.5, y: 0.35 }) // focus point, 0..1; faces sit a bit above the middle
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const [FRAME, setFrame] = useState(200) // fits the column it sits in (the profile photo cell is narrow)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setFrame(Math.min(260, Math.floor(el.clientWidth))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    const u = URL.createObjectURL(src) // made and freed in the same effect, so a re-run never shows a dead link
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the link must be made and freed in the same effect
    setUrl(u)
    createImageBitmap(src).then(setImg)
    return () => URL.revokeObjectURL(u)
  }, [src])
  if (!img || !url) return <div ref={box}><p className="py-10 text-center text-sm text-ink-3">Opening photo</p></div>

  const scale = (FRAME / Math.min(img.width, img.height)) * zoom
  const W = img.width * scale, H = img.height * scale
  const clamp = (v: number, lo: number) => Math.min(0, Math.max(lo, v))
  const ox = clamp(FRAME / 2 - pos.x * W, FRAME - W)
  const oy = clamp(FRAME / 2 - pos.y * H, FRAME - H)

  function save() {
    const c = document.createElement("canvas")
    c.width = c.height = OUT
    const k = OUT / FRAME
    c.getContext("2d")!.drawImage(img!, ox * k, oy * k, W * k, H * k)
    c.toBlob((b) => b && onSave(b), "image/webp", 0.92) // older Safari hands back PNG; the server converts it
  }

  return (
    <div ref={box} className="w-full space-y-3">
      <div
        className="relative mx-auto touch-none overflow-hidden rounded-xl bg-ink"
        style={{ width: FRAME, height: FRAME, cursor: "grab" }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, px: pos.x, py: pos.y } }}
        onPointerMove={(e) => { const d = drag.current; if (d) setPos({ x: Math.min(1, Math.max(0, d.px - (e.clientX - d.x) / W)), y: Math.min(1, Math.max(0, d.py - (e.clientY - d.y) / H)) }) }}
        onPointerUp={() => (drag.current = null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
        <img src={url} alt="" draggable={false} className="absolute max-w-none select-none" style={{ left: ox, top: oy, width: W, height: H }} />
        <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/30" />
      </div>
      <p className="text-center text-xs text-ink-3">Drag to move your face into the frame</p>
      <label className="mx-auto flex items-center gap-2 text-xs text-ink-3" style={{ maxWidth: FRAME }}>
        Zoom
        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="flex-1 accent-[var(--color-brand)]" />
      </label>
      <div className="flex flex-nowrap justify-center gap-2 whitespace-nowrap">
        <button type="button" onClick={onCancel} className="h-9 rounded-lg border border-line px-3 text-sm text-ink-2 hover:text-ink">Cancel</button>
        <button type="button" onClick={save} className="h-9 rounded-lg bg-ink px-3 text-sm font-medium text-paper">Save photo</button>
      </div>
    </div>
  )
}

/** Own profile: the same hanging card the hire page shows, with buttons to change or re-frame the photo. */
export function PhotoCard({ url, card }: { url: string | null; card: HireCard }) {
  const input = useRef<HTMLInputElement>(null)
  const [state, send] = useActionState(uploadPhoto, {})
  const [busy, start] = useTransition()
  const [preview, setPreview] = useState<string | null>(null)
  const [editing, setEditing] = useState<Blob | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const shown = preview ?? url

  async function adjust() {
    setErr(null)
    try {
      setEditing(await (await fetch(shown!)).blob())
    } catch {
      setErr("Could not open your photo. Pick it again with Change photo.")
    }
  }
  function saved(blob: Blob) {
    setEditing(null)
    setPreview(URL.createObjectURL(blob))
    const fd = new FormData()
    fd.set("photo", new File([blob], "photo", { type: blob.type }))
    start(() => send(fd))
  }

  const BTN = "inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-line px-2.5 text-xs text-ink-2 transition-colors hover:border-ink/40 hover:text-ink disabled:opacity-40"
  return (
    <div className="w-full">
      {editing ? (
        <PhotoEditor src={editing} onCancel={() => setEditing(null)} onSave={saved} />
      ) : (
        <>
          <div className="mx-auto max-w-[260px]">
            {/* straight thread the card hangs from, like the hire page */}
            <svg aria-hidden className="block h-2 w-full text-ink-3" preserveAspectRatio="none" viewBox="0 0 100 2">
              <line x1="0" y1="1" x2="100" y2="1" stroke="currentColor" strokeWidth="1.6" opacity="0.5" vectorEffect="non-scaling-stroke" />
              <line x1="0" y1="1" x2="100" y2="1" stroke="currentColor" strokeWidth="1.6" strokeDasharray="1.5 2.5" vectorEffect="non-scaling-stroke" />
            </svg>
            <div className="-mt-1"><Card c={{ ...card, photo: shown }} i={0} /></div>
          </div>
          <div className="mt-6 flex flex-nowrap justify-center gap-2">
            <button type="button" disabled={busy} onClick={() => input.current?.click()} className={BTN}>
              <Camera className="h-3.5 w-3.5" strokeWidth={1.75} /> {busy ? "Saving" : shown ? "Change photo" : "Add photo"}
            </button>
            {shown && (
              <button type="button" disabled={busy} onClick={adjust} className={BTN}>
                <Move className="h-3.5 w-3.5" strokeWidth={1.75} /> Adjust
              </button>
            )}
          </div>
        </>
      )}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setEditing(f) }} />
      {(err || state.error) && <p className="mt-2 text-center text-sm text-brand">{err || state.error}</p>}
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

/** Join job referrals: first shows the exact card companies will see, and sends only after the student confirms. */
export function JobJoin({ card, btn }: { card: HireCard; btn: string }) {
  const [open, setOpen] = useState(false)
  const [busy, start] = useTransition()
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={btn}>
        <BriefcaseBusiness className="h-3.5 w-3.5" strokeWidth={1.75} /> Join job referrals
      </button>
    )
  return (
    <div className="space-y-3">
      <p className="text-sm">Companies will see this card on our Hire page: your photo, name, course and skills. Never your phone or email.</p>
      <div className="mx-auto max-w-[190px] pb-2"><Card c={card} i={0} /></div>
      <div className="flex flex-nowrap gap-2 whitespace-nowrap">
        <button type="button" disabled={busy} onClick={() => setOpen(false)} className="h-9 rounded-lg border border-ink/30 px-3 text-sm text-ink transition-colors hover:border-ink/60">Cancel</button>
        <button type="button" disabled={busy} onClick={() => start(() => ask("job"))} className="h-9 rounded-lg bg-[#111] px-3 text-sm font-medium text-white disabled:opacity-50">
          {busy ? "Sending" : "Yes, send request"}
        </button>
      </div>
    </div>
  )
}

/** Leave job referrals (or cancel the request): first tap turns red, second tap does it. */
export function LeaveJob({ label }: { label: string }) {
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
      onClick={() => (sure ? start(() => leaveJob()) : setSure(true))}
      className={`mt-3 h-8 rounded-md px-3 text-xs font-medium transition-colors disabled:opacity-50 ${sure ? "bg-brand text-white" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}
    >
      {busy ? "Removing" : sure ? "Tap again to confirm" : label}
    </button>
  )
}

/** Mounted on the logged-in profile: tells the navbar badge to re-check, since logging in from this page keeps the same URL. */
export function BadgeRefresh() {
  useEffect(() => void dispatchEvent(new Event("student:changed")), [])
  return null
}

const REVIEW_STATE = { pending: "Waiting for approval. It is not on the website yet.", approved: "Live on our website.", hidden: "Not shown on the website right now." } as const

const Stars = ({ n }: { n: number }) => (
  <span className="flex" role="img" aria-label={`${n} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`size-5 ${i <= n ? "fill-brand text-brand" : "text-ink-3"}`} />)}
  </span>
)

/** Write one review, confirm it, send. After that it is read-only (no editing); the admin decides if it goes on the website. */
export function ReviewForm({ mine }: { mine: { rating: number; body: string; status: keyof typeof REVIEW_STATE } | null }) {
  const [msg, action, pending] = useActionState(saveReview, null)
  const [rating, setRating] = useState(0)
  const [body, setBody] = useState("")
  const [confirming, setConfirming] = useState(false)

  if (mine) {
    return (
      <div className="grid gap-2">
        <Stars n={mine.rating} />
        <p className="text-sm leading-relaxed text-ink">{mine.body}</p>
        <p className="text-sm text-ink-3">{REVIEW_STATE[mine.status]}</p>
      </div>
    )
  }

  const ready = rating > 0 && body.trim().length >= 20
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="rating" value={rating} />
      <textarea hidden name="body" value={body} readOnly />
      {confirming ? (
        <div className="grid gap-3 rounded-lg border border-line bg-paper p-3">
          <p className="text-sm font-medium text-ink">Send this review? You cannot change it after.</p>
          <Stars n={rating} />
          <p className="text-sm leading-relaxed text-ink-2">{body.trim()}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button disabled={pending} className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-[#b42318] disabled:opacity-50">{pending ? "Sending..." : "Yes, send"}</button>
            <button type="button" disabled={pending} onClick={() => setConfirming(false)} className="inline-flex h-9 items-center rounded-lg border border-line bg-paper-card px-3 text-sm font-medium text-ink hover:border-ink/40">Go back</button>
          </div>
        </div>
      ) : (
        <>
          <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded p-0.5 text-ink-3 transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-brand">
                <Star className={`size-6 ${n <= rating ? "fill-brand text-brand" : ""}`} />
              </button>
            ))}
          </div>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={400} rows={4} placeholder="What was it like learning at CAD Desk? What did you build or get?" className="w-full resize-y rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-3" />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={!ready} onClick={() => setConfirming(true)} className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-[#b42318] disabled:opacity-50">Review and send</button>
            <span className="text-xs text-ink-3">{body.trim().length}/400 · at least 20 letters</span>
          </div>
        </>
      )}
      {msg?.error && <p role="alert" className="text-sm text-brand">{msg.error}</p>}
    </form>
  )
}

/** Delete my account: first tap arms it, second tap deletes. The server re-checks everything. */
export function DeleteAccount() {
  const [sure, setSure] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 6000)
    return () => clearTimeout(t)
  }, [sure])
  return (
    <div className="space-y-2">
      {sure && <p className="text-sm text-ink-2">This deletes your login, profile, photo and course records. An approved review stays on our website. This can&apos;t be undone.</p>}
      <button
        type="button"
        disabled={busy}
        onClick={() => (sure ? start(async () => { const r = await deleteMyAccount(); setSure(false); if (r?.error) setError(r.error) }) : (setError(null), setSure(true)))}
        className={`inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium transition-colors disabled:opacity-50 ${sure ? "bg-brand text-white hover:bg-[#b42318]" : "border border-brand text-brand hover:bg-brand hover:text-white"}`}
      >
        {busy ? "Deleting" : sure ? "Tap again to delete my account" : "Delete my account"}
      </button>
      {error && <p role="alert" className="text-sm text-brand-deep">{error}</p>}
    </div>
  )
}
