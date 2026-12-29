// Universities where CAD Desk has trained students and received appreciation letters (home page).
// Managed from /admin/universities (Supabase table `universities`, images in the `universities` storage bucket).
// The list below is only a fallback for when the table is empty or Supabase can't be reached.
export type University = {
  id: string
  name: string
  short: string
  place: string
  /** Logo image URL (WebP). */
  logo: string
  /** logo is white on transparent, so it sits on a navy circle */
  dark?: boolean
  /** Appreciation letter image (WebP). Set it and the logo shows the letter on hover and opens /appreciation/<id> on click. */
  letter?: string
}

const local = (id: string) => `/images/universities/${id}.webp`

export const FALLBACK_UNIVERSITIES: University[] = [
  { id: "kaziranga", name: "The Assam Kaziranga University", short: "Kaziranga University", place: "Jorhat" },
  { id: "gimt", name: "Girijananda Chowdhury Institute of Management and Technology", short: "GIMT", place: "Guwahati" },
  { id: "golaghat", name: "Golaghat Engineering College", short: "Golaghat Engg. College", place: "Golaghat" },
  { id: "rist", name: "Regional Institute of Science and Technology", short: "RIST", place: "Meghalaya" },
  { id: "bongaigaon", name: "Bongaigaon Polytechnic", short: "Bongaigaon Polytechnic", place: "Bongaigaon" },
  { id: "udalguri", name: "Udalguri Polytechnic", short: "Udalguri Polytechnic", place: "Bhergaon" },
  { id: "morigaon", name: "Morigaon Polytechnic", short: "Morigaon Polytechnic", place: "Morigaon" },
].map((u) => ({ ...u, logo: local(u.id), letter: `/images/appreciation/${u.id}.webp` }))

/** Row shape in the `universities` table. */
export type UniversityRow = {
  id: string
  name: string
  short: string
  place: string
  logo_url: string | null
  logo_dark: boolean
  letter_url: string | null
  sort_order: number
  is_visible: boolean
}

export const toUniversity = (r: UniversityRow): University => ({
  id: r.id,
  name: r.name,
  short: r.short,
  place: r.place,
  logo: r.logo_url || local(r.id),
  dark: r.logo_dark,
  letter: r.letter_url || undefined,
})
