"use server"

import { revalidatePath } from "next/cache"

import { getSupabaseAuth, isAdmin } from "@/lib/supabase/auth"
import { getSupabaseAdmin } from "@/lib/supabase/server"
import { syncGoogleReviews } from "@/lib/google-places"

async function admin() {
  const auth = await getSupabaseAuth()
  const {
    data: { user },
  } = await auth.auth.getUser()
  if (!isAdmin(user)) throw new Error("Not allowed")
  const db = getSupabaseAdmin()
  if (!db) throw new Error("Supabase is not configured")
  return db
}

const done = () => {
  revalidatePath("/admin", "layout")
  revalidatePath("/") // the home page shows approved reviews
}

export async function setReview(id: string, status: "pending" | "approved" | "hidden") {
  if (!["pending", "approved", "hidden"].includes(status)) throw new Error("Not allowed")
  const { error } = await (await admin()).from("reviews").update({ status, updated_at: new Date().toISOString() }).eq("id", id)
  if (error) throw new Error(error.message)
  done()
}

export async function deleteReview(id: string) {
  const { error } = await (await admin()).from("reviews").delete().eq("id", id)
  if (error) throw new Error(error.message)
  done()
}

/** Same import the morning job does, on demand. Returns how many new reviews came in. */
export async function fetchGoogleReviews() {
  await admin()
  const added = await syncGoogleReviews()
  done()
  return added
}
