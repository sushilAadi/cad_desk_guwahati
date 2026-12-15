import { NextResponse } from "next/server"

import { currentStudent } from "@/lib/student"

export const dynamic = "force-dynamic"

/** Who is logged in, for the top bar. Read on the client so pages stay cached. */
export async function GET() {
  const me = await currentStudent()
  return NextResponse.json(me ? { name: me.name, phone: `+91 ${me.phone.slice(2, 7)} ${me.phone.slice(7)}` } : null, {
    headers: { "Cache-Control": "private, no-store" },
  })
}
