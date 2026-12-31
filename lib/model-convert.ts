import { AnimationClip, BufferAttribute, BufferGeometry, Color, DoubleSide, Group, LoadingManager, Mesh, MeshBasicMaterial, MeshPhongMaterial, MeshStandardMaterial, type Material, type Object3D } from "three"
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js"
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js"
import { gltfLoader, type Model } from "./model-scene"
import { extOf, MODEL_TYPES } from "./project-formats"

/** Every accepted 3D file becomes one .glb here, in the admin's browser, so the website only ever shows one format. `original` is set when the file can be uploaded as it is. */
export type Opened = Model & { original: Blob | null; triangles: number; missing: string[] }

const GREY = "#b9bcc0"
const plain = (color: Color | string = GREY) => new MeshStandardMaterial({ color, metalness: 0.15, roughness: 0.5, side: DoubleSide })

type OcctMesh = { color?: number[]; brep_faces: { first: number; last: number; color: number[] | null }[]; attributes: { position: { array: number[] }; normal?: { array: number[] } }; index: { array: number[] } }

/** STEP, IGES: exact CAD shapes, turned into surfaces by a worker so the page stays responsive. */
async function readCad(file: File, format: "step" | "iges"): Promise<Object3D> {
  const buffer = new Uint8Array(await file.arrayBuffer())
  const worker = new Worker("/occt/worker.js")
  try {
    const result = await new Promise<{ success: boolean; meshes: OcctMesh[] }>((ok, no) => {
      worker.onmessage = (e) => ok(e.data)
      worker.onerror = () => no(new Error("The CAD reader could not start."))
      worker.postMessage({ format, buffer }, [buffer.buffer])
    })
    if (!result.success) throw new Error("This CAD file could not be read. Export it again as STEP.")
    // one mesh per colour: an assembly of a thousand parts still draws fast
    const byColor = new Map<string, BufferGeometry[]>()
    for (const m of result.meshes) {
      const position = new BufferAttribute(new Float32Array(m.attributes.position.array), 3)
      const normal = m.attributes.normal ? new BufferAttribute(new Float32Array(m.attributes.normal.array), 3) : null
      const faces = new Map<string, number[]>()
      const add = (color: number[] | null | undefined, from: number, to: number) => {
        const key = (color ?? m.color ?? []).join()
        const list = faces.get(key) ?? faces.set(key, []).get(key)!
        for (let i = from; i < to; i++) list.push(m.index.array[i])
      }
      if (m.brep_faces.some((f) => f.color)) for (const f of m.brep_faces) add(f.color, f.first * 3, (f.last + 1) * 3)
      else add(null, 0, m.index.array.length)
      for (const [key, index] of faces) {
        const g = new BufferGeometry().setAttribute("position", position)
        if (normal) g.setAttribute("normal", normal)
        else g.computeVertexNormals()
        g.setIndex(index)
        ;(byColor.get(key) ?? byColor.set(key, []).get(key)!).push(compact(g))
      }
    }
    if (byColor.size === 1 && byColor.has("0,0,0")) byColor.set("", byColor.get("0,0,0")!).delete("0,0,0") // black everywhere means no colour was chosen
    const group = new Group()
    for (const [key, list] of byColor) group.add(new Mesh(mergeGeometries(list), plain(key ? new Color().setRGB(...(key.split(",").map(Number) as [number, number, number]), "srgb") : GREY)))
    group.rotation.x = -Math.PI / 2 // CAD files count height on Z, the web on Y
    return group
  } finally {
    worker.terminate()
  }
}

/** Keeps only the points a geometry really uses. */
function compact(g: BufferGeometry) {
  const index = g.index!.array
  const seen = new Map<number, number>()
  const next = Array.from(index, (i) => seen.get(i) ?? (seen.set(i, seen.size), seen.size - 1))
  const out = new BufferGeometry().setIndex(next)
  for (const name of ["position", "normal"]) {
    const from = g.getAttribute(name)
    if (!from) continue
    const to = new Float32Array(seen.size * 3)
    for (const [a, b] of seen) for (let k = 0; k < 3; k++) to[b * 3 + k] = from.array[a * 3 + k]
    out.setAttribute(name, new BufferAttribute(to, 3))
  }
  return out
}

/** Older material kinds become the one kind .glb knows. */
function standard(m: Material) {
  if (m instanceof MeshStandardMaterial || m instanceof MeshBasicMaterial) return m
  const old = m as MeshPhongMaterial
  const s = plain(old.color ?? GREY)
  s.name = m.name
  s.map = old.map ?? null
  s.normalMap = old.normalMap ?? null
  s.vertexColors = m.vertexColors
  s.opacity = m.opacity
  s.transparent = m.transparent
  s.alphaTest = m.alphaTest
  return s
}

async function read(files: File[], missing: Set<string>): Promise<Model & { original?: Blob }> {
  const main = files.find((f) => MODEL_TYPES.includes(extOf(f.name)))!
  const ext = extOf(main.name)
  const urls = new Map(files.map((f) => [f.name.toLowerCase(), URL.createObjectURL(f)]))
  const manager = new LoadingManager()
  // pictures and side files are looked up by name among the chosen files; never fetched from elsewhere
  manager.setURLModifier((u) => {
    if (/^(blob|data):|^\/draco\//.test(u)) return u
    const name = decodeURIComponent(u).split(/[\\/]/).pop()!
    const found = urls.get(name.toLowerCase())
    if (!found) missing.add(name)
    return found ?? "data:,"
  })
  const settled = new Promise<void>((ok) => (manager.onLoad = ok))
  const zUp = (o: Object3D) => ((o.rotation.x = -Math.PI / 2), o)
  const bytes = () => main.arrayBuffer()
  const text = () => main.text()
  let pictures = false
  let model: Model & { original?: Blob }
  try {
    switch (ext) {
      case "glb":
      case "gltf": {
        const { loader, done } = gltfLoader(manager)
        const gltf = await loader.parseAsync(await bytes(), "").finally(done)
        return { scene: gltf.scene, animations: gltf.animations, original: ext === "glb" && files.length === 1 ? main : undefined }
      }
      case "step":
      case "stp":
        return { scene: await readCad(main, "step"), animations: [] }
      case "iges":
      case "igs":
        return { scene: await readCad(main, "iges"), animations: [] }
      case "stl": {
        const { STLLoader } = await import("three/addons/loaders/STLLoader.js")
        const g = new STLLoader().parse(await bytes())
        g.deleteAttribute("normal") // flat facets need no normals; shared corners make the file about three times smaller
        const colors = g.hasAttribute("color")
        const material = plain(colors ? "#ffffff" : GREY)
        material.vertexColors = colors
        material.flatShading = true
        return { scene: zUp(new Mesh(mergeVertices(g, 0), material)), animations: [] }
      }
      case "ply": {
        const { PLYLoader } = await import("three/addons/loaders/PLYLoader.js")
        const g = new PLYLoader().parse(await bytes())
        if (!g.index) throw new Error("This PLY has only points, no surfaces.")
        if (!g.hasAttribute("normal")) g.computeVertexNormals()
        const material = plain(g.hasAttribute("color") ? "#ffffff" : GREY)
        material.vertexColors = g.hasAttribute("color")
        return { scene: zUp(new Mesh(g, material)), animations: [] }
      }
      case "3mf": {
        const { ThreeMFLoader } = await import("three/addons/loaders/3MFLoader.js")
        return { scene: zUp(new ThreeMFLoader(manager).parse(await bytes())), animations: [] }
      }
      case "obj": {
        const [{ OBJLoader }, { MTLLoader }] = await Promise.all([import("three/addons/loaders/OBJLoader.js"), import("three/addons/loaders/MTLLoader.js")])
        const loader = new OBJLoader(manager)
        const mtl = files.find((f) => extOf(f.name) === "mtl")
        if (mtl) {
          const materials = new MTLLoader(manager).parse(await mtl.text(), "")
          materials.preload()
          loader.setMaterials(materials)
        }
        pictures = !!mtl && /^\s*map_/im.test(await mtl.text())
        model = { scene: loader.parse(await text()), animations: [] }
        break
      }
      case "fbx": {
        const { FBXLoader } = await import("three/addons/loaders/FBXLoader.js")
        let started = false
        manager.onStart = () => (started = true)
        const scene = new FBXLoader(manager).parse(await bytes(), "")
        pictures = started
        model = { scene, animations: scene.animations ?? [] }
        break
      }
      default: {
        const { ColladaLoader } = await import("three/addons/loaders/ColladaLoader.js")
        let started = false
        manager.onStart = () => (started = true)
        const dae = new ColladaLoader(manager).parse(await text(), "")
        if (!dae) throw new Error("This DAE file could not be read.")
        pictures = started
        model = { scene: dae.scene, animations: dae.scene.animations ?? [] }
      }
    }
    if (pictures) await Promise.race([settled, new Promise((ok) => setTimeout(ok, 15000))])
    return model
  } finally {
    for (const u of urls.values()) URL.revokeObjectURL(u)
  }
}

export async function openModel(files: File[]): Promise<Opened> {
  const missing = new Set<string>()
  const { scene, animations, original } = await read(files, missing)
  const root = new Group() // "turn" buttons act on this one
  root.add(scene)
  let triangles = 0
  const drop: Object3D[] = []
  const made = new Map<Material, Material>()
  const conv = (m: Material) => made.get(m) ?? made.set(m, standard(m)).get(m)!
  root.traverse((o) => {
    if (o instanceof Mesh) {
      const g = o.geometry as BufferGeometry
      triangles += (g.index?.count ?? g.getAttribute("position")?.count ?? 0) / 3
      if (original) return
      o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material)
      for (const m of [o.material].flat() as MeshStandardMaterial[]) if (m.map) m.map.userData.mimeType ??= m.transparent || m.alphaTest ? "image/png" : "image/jpeg"
    } else if (!original && ("isLine" in o || "isPoints" in o || "isLight" in o || "isCamera" in o)) drop.push(o)
  })
  for (const o of drop) if (!o.children.length) o.removeFromParent()
  if (triangles < 1) throw new Error("No 3D surfaces were found in this file. It may be a 2D drawing.")
  // pictures that were not chosen together with the file
  if (!original)
    for (const m of made.values()) {
      const s = m as MeshStandardMaterial
      for (const key of ["map", "normalMap"] as const) {
        const img = s[key]?.image as { width?: number } | undefined
        if (s[key] && !img?.width) s[key] = null
      }
      // plain white means no colour was chosen; grey shows the shape better
      if (!s.map && !s.vertexColors && s.color.getHex() === 0xffffff) s.color.set(GREY)
    }
  return { scene: root, animations, original: original ?? null, triangles: Math.round(triangles), missing: [...missing] }
}

export async function toGlb({ scene, animations, original }: Opened): Promise<Blob> {
  if (original && scene.quaternion.angleTo(new Group().quaternion) < 1e-6) return original
  const clips = animations.filter((a): a is AnimationClip => a.duration > 0)
  const out = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 2048, animations: clips })
  return new Blob([out as ArrayBuffer], { type: "model/gltf-binary" })
}
