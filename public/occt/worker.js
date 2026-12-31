// Reads STEP / IGES / BREP files in the admin's browser (occt-import-js, LGPL-2.1, licences beside this file).
importScripts("/occt/occt-import-js.js")
onmessage = async ({ data }) => {
  try {
    const occt = await occtimportjs({ locateFile: (f) => "/occt/" + f })
    postMessage(occt.ReadFile(data.format, data.buffer, { linearDeflectionType: "bounding_box_ratio", linearDeflection: 0.001, angularDeflection: 0.35 }))
  } catch (e) {
    postMessage({ success: false, error: String(e) })
  }
}
