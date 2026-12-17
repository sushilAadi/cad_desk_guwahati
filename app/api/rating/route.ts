import { NextResponse } from "next/server"

import { googleRating } from "@/lib/google-places"

export const revalidate = 86400 // one Google call a day at most

export async function GET() {
  return NextResponse.json(await googleRating())
}
