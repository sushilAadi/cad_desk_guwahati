/** A person's name: letters in any language, spaces, . ' - only. Emoji, numbers and symbols are removed. Null if under 2 letters are left. */
export function cleanName(raw: string | null | undefined): string | null {
  const s = (raw ?? "").replace(/[^\p{L}\p{M} .'-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80)
  return (s.match(/\p{L}/gu)?.length ?? 0) >= 2 ? s : null
}
