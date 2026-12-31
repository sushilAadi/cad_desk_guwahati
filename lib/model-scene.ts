import { AnimationMixer, Box3, Color, DirectionalLight, Mesh, PerspectiveCamera, PMREMGenerator, Scene, Texture, Vector3, WebGLRenderer, type AnimationClip, type Material, type Object3D } from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js"
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js"

export type Model = { scene: Object3D; animations: AnimationClip[] }

/** Reader for .glb/.gltf, including the two usual kinds of compressed files. Call done() after loading. */
export function gltfLoader(manager?: ConstructorParameters<typeof GLTFLoader>[0]) {
  const draco = new DRACOLoader().setDecoderPath("/draco/")
  const loader = new GLTFLoader(manager).setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder)
  return { loader, done: () => draco.dispose() }
}

export function eachMaterial(root: Object3D, fn: (m: Material) => void) {
  root.traverse((o) => {
    if (o instanceof Mesh) for (const m of [o.material].flat()) fn(m)
  })
}

/** Draws a model of any size in `el`, turning slowly until someone touches it. */
export function mountModel(el: HTMLElement, { scene: root, animations }: Model) {
  const renderer = new WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const canvas = renderer.domElement
  canvas.style.cssText = "display:block;width:100%;height:100%;cursor:grab"
  el.append(canvas)

  const scene = new Scene()
  scene.background = new Color("#e9e6e1") // the same in light and dark theme, so dark parts stay visible
  const pmrem = new PMREMGenerator(renderer)
  const room = pmrem.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = room.texture
  scene.environmentIntensity = 0.75
  const sun = new DirectionalLight("#ffffff", 1.6)
  scene.add(root, sun)

  const camera = new PerspectiveCamera(35, 1, 0.1, 100)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches
  controls.autoRotateSpeed = 1.2
  controls.addEventListener("start", () => (controls.autoRotate = false))

  const fit = () => {
    const box = new Box3().setFromObject(root)
    const c = box.getCenter(new Vector3())
    const r = box.getSize(new Vector3()).length() / 2 || 1
    const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect))
    const d = (r / Math.sin(half)) * 0.95
    camera.position.copy(new Vector3(0.75, 0.5, 1).setLength(d).add(c))
    camera.near = r / 200
    camera.far = d + r * 20
    camera.updateProjectionMatrix()
    controls.target.copy(c)
    controls.minDistance = r / 20
    controls.maxDistance = d * 4
    sun.position.copy(c).add(new Vector3(1, 2, 1.5).multiplyScalar(r))
    sun.target.position.copy(c)
    sun.target.updateMatrixWorld()
    controls.update()
    dirty = true
  }

  const mixer = new AnimationMixer(root)
  const clip = animations.find((a) => a.duration > 0)
  if (clip) mixer.clipAction(clip).play()

  let dirty = true
  let last = performance.now()
  const size = new ResizeObserver(() => {
    if (!el.clientWidth || !el.clientHeight) return
    renderer.setSize(el.clientWidth, el.clientHeight, false)
    camera.aspect = el.clientWidth / el.clientHeight
    camera.updateProjectionMatrix()
    dirty = true
  })
  camera.aspect = (el.clientWidth || 1) / (el.clientHeight || 1)
  size.observe(el)
  fit()

  // draws only when something changed, to spare phone batteries
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    if (clip) mixer.update(dt)
    if (controls.update(dt) || clip || dirty) renderer.render(scene, camera)
    dirty = false
  })

  return {
    fit,
    /** The view on screen as a picture, 1200 px wide. */
    async snapshot() {
      const [w, h] = [1200, 900]
      const cam = camera.clone()
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      const ratio = renderer.getPixelRatio()
      renderer.setPixelRatio(1)
      renderer.setSize(w, h, false)
      renderer.render(scene, cam)
      const copy = document.createElement("canvas")
      copy.width = w
      copy.height = h
      copy.getContext("2d")!.drawImage(canvas, 0, 0) // read at once: the 3D canvas is wiped after each frame
      renderer.setPixelRatio(ratio)
      renderer.setSize(el.clientWidth, el.clientHeight, false)
      dirty = true
      return copy
    },
    dispose() {
      renderer.setAnimationLoop(null)
      size.disconnect()
      controls.dispose()
      scene.remove(root)
      room.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss() // browsers allow only a few 3D views at a time
      canvas.remove()
    },
  }
}

/** Frees the memory of a model that is no longer needed. */
export function disposeModel(root: Object3D) {
  root.traverse((o) => {
    if (o instanceof Mesh) o.geometry.dispose()
  })
  eachMaterial(root, (m) => {
    for (const v of Object.values(m)) if (v instanceof Texture) v.dispose()
    m.dispose()
  })
}
