import { NextResponse, type NextRequest } from "next/server"
import { searchHire } from "@/lib/hire"

/** GET /api/hire?q=autocad,revit&page=1 -> one page (20) of hire cards. Public data only; CDN-cached for a minute. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 120)
  const page = Math.min(50, Math.max(0, Number(req.nextUrl.searchParams.get("page")) || 0))
  return NextResponse.json(await searchHire(q, page), {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
  })
}
