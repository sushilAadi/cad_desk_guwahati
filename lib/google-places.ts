import "server-only"

import { unstable_cache } from "next/cache"

import { SITE_MAPS_URL, SITE_PLACE_ID, SITE_RATING } from "@/lib/site"
import { getSupabaseAdmin } from "@/lib/supabase/server"

type GReview = { name: string; rating: number; text?: { text: string }; originalText?: { text: string }; authorAttribution?: { displayName?: string; uri?: string }; publishTime?: string }
type Place = { rating?: number; userRatingCount?: number; reviews?: GReview[] }

const NO_STORE = { cache: "no-store" as const } // caching is done once, around the whole lookup (below)

/**
 * No Place ID saved: search Google for the centre and keep only the result whose Maps link has our own listing
 * number (cid), so a similar-named business can never be picked. Only runs inside the daily cache below.
 */
async function placeId(key: string): Promise<string | null> {
  if (SITE_PLACE_ID) return SITE_PLACE_ID
  const cid = new URL(SITE_MAPS_URL).searchParams.get("cid")
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.googleMapsUri" },
    body: JSON.stringify({ textQuery: "CAD Desk Guwahati Noonmati" }),
    ...NO_STORE,
  })
  if (!r.ok) return console.error("[google places] search", r.status, (await r.text()).slice(0, 300)), null
  const { places = [] } = (await r.json()) as { places?: { id: string; googleMapsUri?: string }[] }
  const id = places.find((p) => cid && p.googleMapsUri?.includes(cid))?.id ?? null
  if (!id) console.error("[google places] listing not found in search", places.map((p) => p.googleMapsUri).join(" "))
  return id
}

/**
 * The whole Google lookup, kept in Next's data cache for a day and shared by every visitor, page refresh, the top bar
 * and the admin button: Google is asked at most about once a day (2 calls: find the listing, then read it).
 * A failure throws, so it is not cached; the site shows the saved rating instead.
 */
const cachedPlace = unstable_cache(
  async (): Promise<Place> => {
    const key = process.env.GOOGLE_PLACES_KEY
    if (!key) throw new Error("GOOGLE_PLACES_KEY is not set")
    const id = await placeId(key)
    if (!id) throw new Error("listing not found")
    const r = await fetch(`https://places.googleapis.com/v1/places/${id}`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews" },
      ...NO_STORE,
    })
    if (!r.ok) throw new Error(`details ${r.status} ${(await r.text()).slice(0, 300)}`)
    return (await r.json()) as Place
  },
  ["google-place-v1"],
  { revalidate: 86400 },
)

async function place(): Promise<Place | null> {
  try {
    return await cachedPlace()
  } catch (e) {
    console.error("[google places]", e instanceof Error ? e.message : e)
    return null
  }
}

/** Live Google rating, or the saved snapshot if Google can't be reached. */
export async function googleRating() {
  const p = await place()
  return p?.rating && p.userRatingCount ? { score: p.rating.toFixed(1), reviews: p.userRatingCount } : SITE_RATING
}

/**
 * Adds Google reviews we haven't seen yet, as 'pending' (Waiting in Admin > Reviews). Reviews already here are left
 * alone, so the admin's Approve / Hide choice sticks. Google sends at most 5 reviews per call.
 */
export async function syncGoogleReviews() {
  const db = getSupabaseAdmin()
  const rows = ((await place())?.reviews ?? [])
    .map((g) => ({ g, body: (g.originalText?.text ?? g.text?.text ?? "").trim() }))
    .filter(({ body }) => body) // star-only reviews have nothing to show
    .map(({ g, body }) => ({
      source: "google",
      google_id: g.name,
      name: g.authorAttribution?.displayName ?? "Google user",
      author_url: g.authorAttribution?.uri ?? null,
      rating: Math.min(5, Math.max(1, Math.round(g.rating))),
      body,
      published_at: g.publishTime ?? null,
      status: "pending",
    }))
  if (!db || !rows.length) return 0
  const { data, error } = await db.from("reviews").upsert(rows, { onConflict: "google_id", ignoreDuplicates: true }).select("id")
  if (error) throw new Error(error.message)
  return data?.length ?? 0
}
