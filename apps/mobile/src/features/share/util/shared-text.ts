/** The text of a share, ready to hand to the share screen: one line of spaces, at most `maxLength` characters; null when there is none. */
export function sharedTextOf(text: string | null | undefined, maxLength: number): string | null {
  const clean = text?.replace(/\s+/g, ' ').trim().slice(0, maxLength).trim()
  return clean ? clean : null
}
