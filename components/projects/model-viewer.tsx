"use client"

import { useEffect, useRef, useState } from "react"
import { disposeModel, gltfLoader, mountModel } from "@/lib/model-scene"

/** Turn, zoom and move an uploaded 3D model. */
export default function ModelViewer({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<number | "ready" | "error">(0)

  useEffect(() => {
    let gone = false
    let stop = () => {}
    const { loader, done } = gltfLoader()
    loader
      .loadAsync(src, (e) => !gone && e.total && setState(Math.min(99, Math.round((e.loaded / e.total) * 100))))
      .then((model) => {
        if (gone) return disposeModel(model.scene)
        const view = mountModel(box.current!, model)
        stop = () => (view.dispose(), disposeModel(model.scene))
        setState("ready")
      })
      .catch(() => !gone && setState("error"))
      .finally(done)
    return () => {
      gone = true
      stop()
    }
  }, [src])

  return (
    <div className="absolute inset-0 bg-[#e9e6e1] text-[#1c1917]">
      <div ref={box} role="img" aria-label={`${title}, 3D model`} className="absolute inset-0" />
      {state === "ready" ? (
        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs opacity-60">Drag to turn, pinch or scroll to zoom</p>
      ) : (
        <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-sm">
          {state === "error" ? "The 3D view could not open on this device. The pictures are below." : `Loading 3D${state ? ` ${state}%` : ""}…`}
        </p>
      )}
    </div>
  )
}
