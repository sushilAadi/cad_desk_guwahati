import { IMAGE_TYPES, MAX_GIF, extOf, whyNot } from "@/lib/project-formats"

export type NewPicture = { blob: Blob; type: "webp" | "jpg" | "gif"; w: number; h: number }

/** An animated WebP says so in its first bytes. */
const isAnimated = async (f: File) => new TextDecoder("latin1").decode(await f.slice(0, 64).arrayBuffer()).includes("ANIM")

export async function fromCanvas(canvas: HTMLCanvasElement): Promise<NewPicture> {
  const make = (type: string, q: number) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, q))
  let blob = await make("image/webp", 0.86)
  if (blob?.type !== "image/webp") blob = await make("image/jpeg", 0.88) // Safari cannot write WebP
  if (!blob) throw new Error("This picture is too large for the browser.")
  return { blob, type: blob.type === "image/webp" ? "webp" : "jpg", w: canvas.width, h: canvas.height }
}

/** Shrinks a picture to 2000 px and a small file. GIFs and moving WebPs stay exactly as they are. */
export async function readPicture(file: File): Promise<NewPicture> {
  const ext = extOf(file.name)
  if (!IMAGE_TYPES.includes(ext)) throw new Error(whyNot(file.name))
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name}: this picture could not be opened. Save it again as JPG or PNG.`)
  })
  const { width, height } = bitmap
  if (ext === "gif" || (ext === "webp" && (await isAnimated(file)))) {
    bitmap.close()
    if (file.size > MAX_GIF) throw new Error(`${file.name}: moving pictures can be up to 15 MB. Make it shorter or smaller.`)
    const type = ext as "gif" | "webp"
    return { blob: new Blob([file], { type: `image/${type}` }), type, w: width, h: height }
  }
  const k = Math.min(1, 2000 / Math.max(width, height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(width * k))
  canvas.height = Math.max(1, Math.round(height * k))
  const ctx = canvas.getContext("2d")!
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return fromCanvas(canvas)
}

/** Sends one file to its one-time address. XMLHttpRequest because fetch cannot report progress. */
export function send(url: string, blob: Blob, progress: (bytes: number) => void) {
  return new Promise<void>((ok, no) => {
    const body = new FormData()
    body.append("cacheControl", "31536000")
    body.append("", blob)
    const x = new XMLHttpRequest()
    x.open("PUT", url)
    x.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    x.upload.onprogress = (e) => progress(e.loaded)
    x.onerror = () => no(new Error("The upload stopped. Check your internet and press Save again."))
    x.onload = () => {
      if (x.status < 300) return ok()
      let why = ""
      try {
        why = JSON.parse(x.responseText).message
      } catch {}
      no(new Error(`Upload failed: ${why || x.status}`))
    }
    x.send(body)
  })
}
