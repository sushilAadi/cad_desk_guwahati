import "server-only"

import { getSupabaseAdmin } from "@/lib/supabase/server"
import { FALLBACK_UNIVERSITIES, toUniversity, type University, type UniversityRow } from "@/lib/universities"

/** Visible universities in display order; the built-in list if the table is empty or unreachable. */
export async function getUniversities(): Promise<University[]> {
  const supabase = getSupabaseAdmin()
  if (!supabase) return FALLBACK_UNIVERSITIES
  const { data, error } = await supabase
    .from("universities")
    .select("*")
    .eq("is_visible", true)
    .order("sort_order")
  if (error || !data?.length) return FALLBACK_UNIVERSITIES
  return (data as UniversityRow[]).map(toUniversity)
}
