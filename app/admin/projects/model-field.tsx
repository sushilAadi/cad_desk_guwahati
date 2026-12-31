"use client"

import { useEffect, useRef, useState } from "react"
import { Camera, RotateCcw, RotateCw, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { Opened } from "@/lib/model-convert"
import { EXPORT_HELP, extOf, MAX_FILE, MODEL_TYPES, SIDE_TYPES, whyNot } from "@/lib/project-formats"

import { FilePicker } from "./file-picker"
import { fromCanvas, type NewPicture } from "./upload"

const MB = (n: number) => `${(n / 1024 / 1024).toFixed(n < 1024 * 1024 ? 2 : 1)} MB`

/** Pick a 3D file, see it straight away, turn it the right way up and take its picture. */
export function ModelField({ has, onBusy, onModel, onPicture }: { has: boolean; onBusy: (busy: boolean) => void; onModel: (glb: Blob | null) => void; onPicture: (p: NewPicture, first: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const live = useRef<{ model: Opened; view: { snapshot(): Promise<HTMLCanvasElement>; fit(): void }; stop: () => void } | null>(null)
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")
  const [info, setInfo] = useState<{ size: number; triangles: number; missing: string[] } | null>(null)

  useEffect(() => () => live.current?.stop(), [])

  const clear = () => {
    live.current?.stop()
    live.current = null
    setInfo(null)
    onModel(null)
  }

  const convert = async () => {
    const { toGlb } = await import("@/lib/model-convert")
    const { model } = live.current!
    const glb = await toGlb(model)
    if (glb.size > MAX_FILE) {
      clear()
      throw new Error(`This model is ${MB(glb.size)} after conversion. The limit is 50 MB. Export it with less detail, or hide small parts like screws first.`)
    }
    onModel(glb)
    setInfo({ size: glb.size, triangles: model.triangles, missing: model.missing })
  }

  const run = async (what: string, job: () => Promise<void>) => {
    setBusy(what)
    onBusy(true)
    setError("")
    try {
      await job()
    } catch (e) {
      console.error(e)
      setError(e instanceof Error ? e.message : "This file could not be opened.")
    } finally {
      setBusy("")
      onBusy(false)
    }
  }

  const pick = (files: File[]) =>
    run("Reading the 3D file… big CAD files can take a minute", async () => {
      const mains = files.filter((f) => MODEL_TYPES.includes(extOf(f.name)))
      const bad = files.find((f) => ![...MODEL_TYPES, ...SIDE_TYPES].includes(extOf(f.name)))
      if (bad) throw new Error(whyNot(bad.name))
      if (!mains.length) throw new Error("Choose the 3D file itself too, not only its pictures.")
      if (mains.length > 1) throw new Error("One 3D model per project. Please choose a single 3D file.")
      if (mains[0].size > 200 * 1024 * 1024) throw new Error("This file is larger than 200 MB. Export it with less detail.")
      const [{ openModel }, { mountModel, disposeModel }] = await Promise.all([import("@/lib/model-convert"), import("@/lib/model-scene")])
      const model = await openModel(files).catch((e) => {
        console.error(e)
        const known = e instanceof Error && /^(This|No|The) /.test(e.message)
        throw known ? e : new Error(`${mains[0].name} could not be opened. Export it again, or try another format from the list.`)
      })
      clear()
      const view = mountModel(box.current!, model)
      live.current = { model, view, stop: () => (view.dispose(), disposeModel(model.scene)) }
      await convert()
      onPicture(await fromCanvas(await view.snapshot()), true)
    })

  const turn = (axis: "x" | "y") =>
    run("Turning…", async () => {
      const { model, view } = live.current!
      const { Vector3 } = await import("three")
      model.scene.rotateOnWorldAxis(axis === "x" ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0), Math.PI / 2)
      view.fit()
      await convert()
    })

  const shoot = () => run("Taking the picture…", async () => onPicture(await fromCanvas(await live.current!.view.snapshot()), false))

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-medium">3D model (optional)</span>
      <FilePicker
        accept={[...MODEL_TYPES, ...SIDE_TYPES].map((t) => `.${t}`).join(",")}
        multiple
        disabled={!!busy}
        onFiles={pick}
        title={info || has ? "Drop another 3D file to replace it" : "Drop a 3D file here"}
        hint="STEP, IGES, STL, GLB, GLTF, OBJ, FBX, 3MF, DAE, PLY. Up to 50 MB."
      />
      {busy ? <p role="status" className="animate-pulse text-sm">{busy}</p> : null}
      {error ? <p role="alert" className="text-destructive text-sm">{error}</p> : null}
      <div className={info || busy ? "flex flex-col gap-2" : "hidden"}>
        <div ref={box} className={`h-80 overflow-hidden rounded-xl border bg-[#e9e6e1] ${info ? "" : "hidden"}`} />
        {info ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={() => turn("x")}><RotateCw className="size-4" /> Tip over</Button>
              <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={() => turn("y")}><RotateCcw className="size-4" /> Turn sideways</Button>
              <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={shoot}><Camera className="size-4" /> Use this view as a picture</Button>
              <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={clear}><Trash2 className="size-4" /> Remove 3D</Button>
            </div>
            <p className="text-muted-foreground text-xs">
              This is how visitors will see it. Size on the website: {MB(info.size)}.
              {info.size > 15 * 1024 * 1024 || info.triangles > 1_500_000 ? " It works, but it will open slowly on phones. A version with less detail would be better." : ""}
            </p>
            {info.missing.length ? <p className="text-xs text-amber-700 dark:text-amber-500">Some colours are missing. To get them, choose these files together with the 3D file: {info.missing.slice(0, 6).join(", ")}{info.missing.length > 6 ? ` and ${info.missing.length - 6} more` : ""}.</p> : null}
          </>
        ) : null}
      </div>
      <details className="rounded-xl border p-4 text-sm">
        <summary className="cursor-pointer font-medium">Which 3D file do I need from SOLIDWORKS, Revit, AutoCAD…?</summary>
        <p className="text-muted-foreground mt-3">Browsers can&apos;t open these programs&apos; own files, so export the model first:</p>
        <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          {EXPORT_HELP.map((h) => (
            <div key={h.app} className="contents">
              <dt className="font-medium">{h.app}</dt>
              <dd className="text-muted-foreground">{h.how}</dd>
            </div>
          ))}
        </dl>
        <p className="text-muted-foreground mt-3">If an OBJ, FBX or GLTF has its colours in separate files, choose all of them together.</p>
      </details>
    </div>
  )
}
