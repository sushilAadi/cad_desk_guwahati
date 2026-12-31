/**
 * Projects shown on /projects. To add one: put its pictures (webp) in public/images/projects/<slug>/ and add an entry here.
 * The first picture is the project's tile on the wall; the rest show in its side panel. w and h are the picture's real size in pixels, so nothing jumps while loading.
 * viewer (optional) is a live 3D page in public/3d/<slug>/, loaded only when someone presses the 3D button.
 */
export interface Shot { file: string; title: string; w: number; h: number }
export interface Project {
  slug: string
  title: string
  category: string
  summary: string
  facts: { label: string; value: string }[]
  software: string[]
  note?: string
  viewer?: string
  shots: Shot[]
}

export const PROJECTS: Project[] = [
  {
    slug: "4-storey-house-assam",
    title: "4-storey house, Assam",
    category: "Architecture",
    summary: "A four-storey family house modelled in 3D from the architect's floor plans. Walk through every room, climb the stairs to the roof terrace, or see it by day, at sunset and at night.",
    facts: [
      { label: "Type", value: "Residential" },
      { label: "Floors", value: "Ground + 3 and roof terrace" },
      { label: "Faces", value: "East, corner plot" },
      { label: "Built from", value: "Architect's floor plans" },
    ],
    software: ["Blender", "Three.js"],
    note: "Room sizes and walls follow the drawing. Furniture, colours, planting and neighbouring houses are our visualisation.",
    viewer: "/3d/4-storey-house-assam/index.html",
    shots: [
      { file: "aerial-day.webp", title: "The house and its street", w: 1000, h: 750 },
      { file: "front-day.webp", title: "Front, morning", w: 900, h: 1125 },
      { file: "drawing-room.webp", title: "Drawing room", w: 1000, h: 750 },
      { file: "bedroom-night.webp", title: "Bedroom at night", w: 900, h: 1080 },
      { file: "roof-sunset.webp", title: "Roof terrace at sunset", w: 1000, h: 680 },
      { file: "kitchen.webp", title: "Kitchen", w: 900, h: 1050 },
      { file: "aerial-night.webp", title: "Night view", w: 900, h: 1125 },
      { file: "dining.webp", title: "Dining", w: 1000, h: 750 },
      { file: "balcony-sunset.webp", title: "Balcony at sunset", w: 900, h: 1000 },
    ],
  },
  // SAMPLE DATA for testing the page. Never merge this into main.
  {"slug": "sample-01", "title": "Sample project 1", "category": "Architecture", "summary": "This is sample text for testing. The real description of the house plan project will go here.", "facts": [{"label": "Type", "value": "Architecture"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD", "Revit"], "shots": [{"file": "1.webp", "title": "House plan", "w": 800, "h": 600}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 880}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 800}]},
  {"slug": "sample-02", "title": "Sample project 2", "category": "Mechanical", "summary": "This is sample text for testing. The real description of the gear box project will go here.", "facts": [{"label": "Type", "value": "Mechanical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SOLIDWORKS"], "shots": [{"file": "1.webp", "title": "Gear box", "w": 800, "h": 680}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 600}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 880}]},
  {"slug": "sample-03", "title": "Sample project 3", "category": "Interior", "summary": "This is sample text for testing. The real description of the living room project will go here.", "facts": [{"label": "Type", "value": "Interior"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SketchUp", "V-Ray"], "shots": [{"file": "1.webp", "title": "Living room", "w": 800, "h": 600}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 680}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 600}]},
  {"slug": "sample-04", "title": "Sample project 4", "category": "Electrical", "summary": "This is sample text for testing. The real description of the wiring plan project will go here.", "facts": [{"label": "Type", "value": "Electrical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD Electrical"], "shots": [{"file": "1.webp", "title": "Wiring plan", "w": 800, "h": 1000}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 600}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 680}]},
  {"slug": "sample-05", "title": "Sample project 5", "category": "Architecture", "summary": "This is sample text for testing. The real description of the office block project will go here.", "facts": [{"label": "Type", "value": "Architecture"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD", "Revit"], "shots": [{"file": "1.webp", "title": "Office block", "w": 800, "h": 1040}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1000}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 600}]},
  {"slug": "sample-06", "title": "Sample project 6", "category": "Mechanical", "summary": "This is sample text for testing. The real description of the engine part project will go here.", "facts": [{"label": "Type", "value": "Mechanical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SOLIDWORKS"], "shots": [{"file": "1.webp", "title": "Engine part", "w": 800, "h": 1120}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1040}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1000}]},
  {"slug": "sample-07", "title": "Sample project 7", "category": "Interior", "summary": "This is sample text for testing. The real description of the kitchen project will go here.", "facts": [{"label": "Type", "value": "Interior"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SketchUp", "V-Ray"], "shots": [{"file": "1.webp", "title": "Kitchen", "w": 800, "h": 560}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1120}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1040}]},
  {"slug": "sample-08", "title": "Sample project 8", "category": "Electrical", "summary": "This is sample text for testing. The real description of the control panel project will go here.", "facts": [{"label": "Type", "value": "Electrical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD Electrical"], "shots": [{"file": "1.webp", "title": "Control panel", "w": 800, "h": 800}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 560}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1120}]},
  {"slug": "sample-09", "title": "Sample project 9", "category": "Architecture", "summary": "This is sample text for testing. The real description of the school building project will go here.", "facts": [{"label": "Type", "value": "Architecture"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD", "Revit"], "shots": [{"file": "1.webp", "title": "School building", "w": 800, "h": 800}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 800}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 560}]},
  {"slug": "sample-10", "title": "Sample project 10", "category": "Mechanical", "summary": "This is sample text for testing. The real description of the water pump project will go here.", "facts": [{"label": "Type", "value": "Mechanical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SOLIDWORKS"], "shots": [{"file": "1.webp", "title": "Water pump", "w": 800, "h": 880}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 800}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 800}]},
  {"slug": "sample-11", "title": "Sample project 11", "category": "Interior", "summary": "This is sample text for testing. The real description of the bedroom project will go here.", "facts": [{"label": "Type", "value": "Interior"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SketchUp", "V-Ray"], "shots": [{"file": "1.webp", "title": "Bedroom", "w": 800, "h": 880}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 800}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 800}]},
  {"slug": "sample-12", "title": "Sample project 12", "category": "Electrical", "summary": "This is sample text for testing. The real description of the lighting layout project will go here.", "facts": [{"label": "Type", "value": "Electrical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD Electrical"], "shots": [{"file": "1.webp", "title": "Lighting layout", "w": 800, "h": 600}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 880}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 800}]},
  {"slug": "sample-13", "title": "Sample project 13", "category": "Architecture", "summary": "This is sample text for testing. The real description of the shop front project will go here.", "facts": [{"label": "Type", "value": "Architecture"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD", "Revit"], "shots": [{"file": "1.webp", "title": "Shop front", "w": 800, "h": 680}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 600}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 880}]},
  {"slug": "sample-14", "title": "Sample project 14", "category": "Mechanical", "summary": "This is sample text for testing. The real description of the chair frame project will go here.", "facts": [{"label": "Type", "value": "Mechanical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SOLIDWORKS"], "shots": [{"file": "1.webp", "title": "Chair frame", "w": 800, "h": 600}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 680}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 600}]},
  {"slug": "sample-15", "title": "Sample project 15", "category": "Interior", "summary": "This is sample text for testing. The real description of the cafe project will go here.", "facts": [{"label": "Type", "value": "Interior"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SketchUp", "V-Ray"], "shots": [{"file": "1.webp", "title": "Cafe", "w": 800, "h": 1000}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 600}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 680}]},
  {"slug": "sample-16", "title": "Sample project 16", "category": "Electrical", "summary": "This is sample text for testing. The real description of the substation project will go here.", "facts": [{"label": "Type", "value": "Electrical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD Electrical"], "shots": [{"file": "1.webp", "title": "Substation", "w": 800, "h": 1040}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1000}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 600}]},
  {"slug": "sample-17", "title": "Sample project 17", "category": "Architecture", "summary": "This is sample text for testing. The real description of the duplex project will go here.", "facts": [{"label": "Type", "value": "Architecture"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD", "Revit"], "shots": [{"file": "1.webp", "title": "Duplex", "w": 800, "h": 1120}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1040}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1000}]},
  {"slug": "sample-18", "title": "Sample project 18", "category": "Mechanical", "summary": "This is sample text for testing. The real description of the bike wheel project will go here.", "facts": [{"label": "Type", "value": "Mechanical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SOLIDWORKS"], "shots": [{"file": "1.webp", "title": "Bike wheel", "w": 800, "h": 560}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 1120}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1040}]},
  {"slug": "sample-19", "title": "Sample project 19", "category": "Interior", "summary": "This is sample text for testing. The real description of the reception project will go here.", "facts": [{"label": "Type", "value": "Interior"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["SketchUp", "V-Ray"], "shots": [{"file": "1.webp", "title": "Reception", "w": 800, "h": 800}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 560}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 1120}]},
  {"slug": "sample-20", "title": "Sample project 20", "category": "Electrical", "summary": "This is sample text for testing. The real description of the solar layout project will go here.", "facts": [{"label": "Type", "value": "Electrical"}, {"label": "Made by", "value": "Student name"}, {"label": "Course", "value": "Course name"}], "software": ["AutoCAD Electrical"], "shots": [{"file": "1.webp", "title": "Solar layout", "w": 800, "h": 800}, {"file": "2.webp", "title": "Picture 2", "w": 800, "h": 800}, {"file": "3.webp", "title": "Picture 3", "w": 800, "h": 560}]},
]

export const findProject = (slug: string) => PROJECTS.find((p) => p.slug === slug)
export const shotSrc = (p: Project, s: Shot) => `/images/projects/${p.slug}/${s.file}`
