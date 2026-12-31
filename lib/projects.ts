/**
 * Projects shown on /projects. New ones are added in Admin > Projects (see projects-server.ts); the ones below are built into the site.
 * To build one in: put its pictures (webp) in public/images/projects/<slug>/ and add an entry here.
 * The first picture is the project's tile on the wall; the rest show in its side panel. w and h are the picture's real size in pixels, so nothing jumps while loading.
 * viewer (optional) is a live 3D page in public/3d/<slug>/, loaded only when someone presses the 3D button.
 */
/** src is set for uploaded pictures; built-in ones are found by their file name. */
export interface Shot { file: string; title: string; w: number; h: number; src?: string }
export interface Project {
  slug: string
  title: string
  category: string
  summary: string
  facts: { label: string; value: string }[]
  /** Shown as "Made with"; leave it out to hide that line. */
  software?: string[]
  note?: string
  viewer?: string
  /** Address of an uploaded 3D model (.glb), shown in our own viewer. */
  model?: string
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
]

export const shotSrc = (p: Project, s: Shot) => s.src ?? `/images/projects/${p.slug}/${s.file}`
