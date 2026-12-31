"use client"

import { useState } from "react"
import { Upload } from "lucide-react"

/** Drag files in, or click to choose them. */
export function FilePicker({ accept, multiple, disabled, title, hint, onFiles }: { accept: string; multiple?: boolean; disabled?: boolean; title: string; hint: string; onFiles: (files: File[]) => void }) {
  const [over, setOver] = useState(false)
  const give = (list: FileList | null) => {
    if (list?.length && !disabled) onFiles([...list])
  }
  return (
    <label
      onDragOver={(e) => (e.preventDefault(), setOver(true))}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        give(e.dataTransfer.files)
      }}
      className={`focus-within:ring-ring flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-2 ${disabled ? "pointer-events-none opacity-50" : ""} ${over ? "border-primary bg-primary/5" : "border-input hover:border-primary/60 hover:bg-muted/40"}`}
    >
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          give(e.target.files)
          e.target.value = "" // so the same file can be chosen again
        }}
      />
      <span className="bg-muted flex size-10 items-center justify-center rounded-full"><Upload className="text-muted-foreground size-5" /></span>
      <span className="text-sm"><span className="text-primary font-semibold">{title}</span> or click to choose</span>
      <span className="text-muted-foreground text-xs">{hint}</span>
    </label>
  )
}
