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
  { id: "iitg", name: "Indian Institute of Technology Guwahati", short: "IIT Guwahati", place: "Guwahati" },
  { id: "nits", name: "National Institute of Technology Silchar", short: "NIT Silchar", place: "Silchar" },
  { id: "iiitg", name: "Indian Institute of Information Technology Guwahati", short: "IIIT Guwahati", place: "Guwahati" },
  { id: "tezu", name: "Tezpur University", short: "Tezpur University", place: "Tezpur" },
  { id: "astu", name: "Assam Science and Technology University", short: "ASTU", place: "Guwahati" },
  { id: "guist", dark: true, name: "Gauhati University, Institute of Science and Technology", short: "GUIST", place: "Guwahati" },
  { id: "duiet", name: "Dibrugarh University, Institute of Engineering and Technology", short: "DUIET", place: "Dibrugarh" },
  { id: "aus", name: "Assam University, Triguna Sen School of Technology", short: "Assam University", place: "Silchar" },
  { id: "adbu", name: "Assam Don Bosco University", short: "ADBU", place: "Guwahati" },
  { id: "adtu", name: "Assam down town University", short: "AdtU", place: "Guwahati" },
].map((u) => ({ ...u, logo: local(u.id) }))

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
