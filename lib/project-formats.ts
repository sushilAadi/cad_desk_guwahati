/** What Admin > Projects accepts, and what to do with files a browser cannot open. */
export const IMAGE_TYPES = ["jpg", "jpeg", "png", "webp", "gif"]
export const MODEL_TYPES = ["glb", "gltf", "step", "stp", "iges", "igs", "stl", "obj", "fbx", "3mf", "dae", "ply"]
/** Files that may come along with an .obj, .gltf, .fbx or .dae. */
export const SIDE_TYPES = ["mtl", "bin", "jpg", "jpeg", "png", "webp"]

export const MAX_FILE = 50 * 1024 * 1024
export const MAX_GIF = 15 * 1024 * 1024
export const MAX_SHOTS = 12

export const extOf = (name: string) => name.split(".").pop()!.toLowerCase()

/** Where to click in each program to get a file that works. */
export const EXPORT_HELP = [
  { app: "SOLIDWORKS", types: ["sldprt", "sldasm", "slddrw"], how: "File > Save As > STEP (.step)" },
  { app: "Revit", types: ["rvt", "rfa"], how: "open a 3D view, then File > Export > FBX" },
  { app: "AutoCAD (3D)", types: ["dwg", "dxf"], how: "type EXPORT, then choose IGES, FBX or STL" },
  { app: "Inventor", types: ["ipt", "iam"], how: "File > Export > CAD Format > STEP" },
  { app: "Fusion", types: ["f3d", "f3z"], how: "File > Export > STEP" },
  { app: "CATIA, Creo, NX", types: ["catpart", "catproduct", "prt", "asm"], how: "File > Save As > STEP" },
  { app: "SketchUp", types: ["skp"], how: "File > Export > 3D Model > OBJ or STL" },
  { app: "Blender", types: ["blend"], how: "File > Export > glTF 2.0 (.glb)" },
  { app: "3ds Max", types: ["max", "3ds"], how: "File > Export > FBX" },
]

/** A plain sentence for a file we cannot take. */
export function whyNot(name: string) {
  const ext = extOf(name)
  const help = EXPORT_HELP.find((h) => h.types.includes(ext))
  if (help) return `${name}: a .${ext} file only opens in ${help.app}. In ${help.app}: ${help.how}. Then upload that file.`
  if (ext === "heic" || ext === "heif") return `${name}: iPhone HEIC pictures don't open in most browsers. Save it as JPG first.`
  if (["mp4", "mov", "avi", "webm"].includes(ext)) return `${name}: videos are not supported. Save a short clip as GIF.`
  if (ext === "pdf") return `${name}: save the PDF page as a JPG or PNG picture first.`
  if (ext === "zip" || ext === "rar") return `${name}: unzip it first, then choose the files inside.`
  return `${name}: this type of file is not supported.`
}
