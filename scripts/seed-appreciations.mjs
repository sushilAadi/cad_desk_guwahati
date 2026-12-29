// One-off: show only the colleges that gave appreciation letters. Older rows are hidden (not deleted); restore them in /admin/universities.
// Usage: node --env-file=.env.local scripts/seed-appreciations.mjs
import { readFileSync } from "node:fs"
import { createClient } from "@supabase/supabase-js"

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
const list = [
  ["kaziranga", "The Assam Kaziranga University", "Kaziranga University", "Jorhat"],
  ["gimt", "Girijananda Chowdhury Institute of Management and Technology", "GIMT", "Guwahati"],
  ["golaghat", "Golaghat Engineering College", "Golaghat Engg. College", "Golaghat"],
  ["rist", "Regional Institute of Science and Technology", "RIST", "Meghalaya"],
  ["bongaigaon", "Bongaigaon Polytechnic", "Bongaigaon Polytechnic", "Bongaigaon"],
  ["udalguri", "Udalguri Polytechnic", "Udalguri Polytechnic", "Bhergaon"],
  ["morigaon", "Morigaon Polytechnic", "Morigaon Polytechnic", "Morigaon"],
]
const bucket = sb.storage.from("universities")
async function upload(path, file) {
  const { error } = await bucket.upload(path, readFileSync(file), { contentType: "image/webp", upsert: true })
  if (error) throw new Error(`${path}: ${error.message}`)
  return bucket.getPublicUrl(path).data.publicUrl
}
for (const [i, [id, name, short, place]] of list.entries()) {
  const logo_url = await upload(`logos/${id}-v2.webp`, `public/images/universities/${id}.webp`)
  const letter_url = await upload(`letters/${id}.webp`, `public/images/appreciation/${id}.webp`)
  const { error } = await sb.from("universities").upsert({ id, name, short, place, logo_url, letter_url, logo_dark: false, is_visible: true, sort_order: i + 1 })
  if (error) throw new Error(`${id}: ${error.message}`)
  console.log("added", id)
}
// hidden rows go after the visible ones, so the admin up/down arrows never meet two equal sort_order values
const { data, error } = await sb.from("universities").select("id").not("id", "in", `(${list.map((l) => l[0]).join(",")})`).order("sort_order")
if (error) throw new Error(error.message)
for (const [i, { id }] of data.entries()) {
  const { error } = await sb.from("universities").update({ is_visible: false, sort_order: list.length + i + 1 }).eq("id", id)
  if (error) throw new Error(`${id}: ${error.message}`)
}
console.log("hidden:", data.map((r) => r.id).join(", "))
await bucket.remove(list.map(([id]) => `logos/${id}.webp`))
const all = await sb.from("universities").select("id, sort_order, is_visible").order("sort_order")
console.log(all.data.map((r) => `${r.sort_order}:${r.id}${r.is_visible ? "" : "(hidden)"}`).join(" "))
