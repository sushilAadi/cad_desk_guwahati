"use client"

import { useRef, useState } from "react"
import { ImageUp, X } from "lucide-react"

/**
 * Drag-and-drop (or click) image picker. Keeps a real <input type="file" name=...> so the form submits it as usual.
 */
export function DropZone({
  name,
  label,
  hint,
  current,
  required,
  previewClassName = "",
}: {
  name: string
  label: string
  hint: string
  current?: string | null
  required?: boolean
  previewClassName?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [file, setFile] = useState<{ url: string; name: string; size: number } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const pick = (f: File | undefined) => {
    setError(null)
    if (!f) return setFile(null)
    if (!f.type.startsWith("image/")) return setError("That isn't an image.")
    if (f.size > 4 * 1024 * 1024) return setError("Image is larger than 4 MB.")
    setFile({ url: URL.createObjectURL(f), name: f.name, size: f.size })
  }

  const clear = () => {
    if (input.current) input.current.value = ""
    setFile(null)
  }

  const shown = file?.url ?? current ?? null

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <label
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setOver(false)
          const f = e.dataTransfer.files[0]
          if (f && input.current) {
            const dt = new DataTransfer()
            dt.items.add(f)
            input.current.files = dt.files
          }
          pick(f)
        }}
        className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
          over ? "border-primary bg-primary/5" : "border-input hover:border-primary/60 hover:bg-muted/40"
        }`}
      >
        <input
          ref={input}
          type="file"
          name={name}
          accept="image/*"
          required={required && !current}
          onChange={(e) => pick(e.target.files?.[0])}
          className="sr-only"
        />
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="" className={`max-h-28 w-auto object-contain ${previewClassName}`} />
        ) : (
          <span className="bg-muted flex size-12 items-center justify-center rounded-full">
            <ImageUp className="text-muted-foreground size-6" />
          </span>
        )}
        <span className="text-sm">
          <span className="text-primary font-semibold">{shown ? "Drop a new image" : "Drop an image here"}</span> or click to browse
        </span>
        <span className="text-muted-foreground text-xs">{hint}</span>
        {file ? (
          <span className="bg-muted flex max-w-full items-center gap-2 rounded-full py-1 pl-3 pr-1 text-xs">
            <span className="truncate">{file.name} &middot; {(file.size / 1024).toFixed(0)} KB</span>
            <button
              type="button"
              aria-label="Remove chosen image"
              onClick={(e) => {
                e.preventDefault()
                clear()
              }}
              className="hover:bg-background flex size-5 items-center justify-center rounded-full"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ) : null}
      </label>
      {error ? <span className="text-destructive text-xs">{error}</span> : null}
    </div>
  )
}
