const LINK = /https?:\/\/[^\s<>"'`]+/i
// What ends a sentence or closes a bracket after a link, and is not part of it.
const TRAILING = /[.,;:!?)\]}»”’]+$/

/** The first http(s) link in a shared text, without the punctuation that follows it in a sentence; null when there is none. */
export function firstLinkIn(text: string): string | null {
  const found = LINK.exec(text)?.[0]
  if (found === undefined) return null
  const link = found.replace(TRAILING, '')
  return /^https?:\/\/[^/?#]+/i.test(link) ? link : null
}
