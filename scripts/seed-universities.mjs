// One-off: copy the built-in university list and logos into Supabase. Safe to re-run (upserts).
// Usage: node --env-file=.env.local scripts/seed-universities.mjs
import { readFileSync } from "node:fs"
import { createClient } from "@supabase/supabase-js"

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const list = [
  ["iitg", "Indian Institute of Technology Guwahati", "IIT Guwahati", "Guwahati"],
  ["nits", "National Institute of Technology Silchar", "NIT Silchar", "Silchar"],
  ["iiitg", "Indian Institute of Information Technology Guwahati", "IIIT Guwahati", "Guwahati"],
  ["tezu", "Tezpur University", "Tezpur University", "Tezpur"],
  ["astu", "Assam Science and Technology University", "ASTU", "Guwahati"],
  ["guist", "Gauhati University, Institute of Science and Technology", "GUIST", "Guwahati", true],
  ["duiet", "Dibrugarh University, Institute of Engineering and Technology", "DUIET", "Dibrugarh"],
  ["aus", "Assam University, Triguna Sen School of Technology", "Assam University", "Silchar"],
  ["adbu", "Assam Don Bosco University", "ADBU", "Guwahati"],
  ["adtu", "Assam down town University", "AdtU", "Guwahati"],
]
for (const [i, [id, name, short, place, dark]] of list.entries()) {
  const path = `logos/${id}.webp`
  const up = await sb.storage.from("universities").upload(path, readFileSync(`public/images/universities/${id}.webp`), { contentType: "image/webp", upsert: true })
  if (up.error) throw new Error(`${id} upload: ${up.error.message}`)
  const logo_url = sb.storage.from("universities").getPublicUrl(path).data.publicUrl
  const { error } = await sb.from("universities").upsert({ id, name, short, place, logo_url, logo_dark: !!dark, sort_order: i + 1 })
  if (error) throw new Error(`${id} row: ${error.message}`)
  console.log("ok", id)
}
