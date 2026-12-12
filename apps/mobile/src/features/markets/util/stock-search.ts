type SearchLimits = { minLength: number; maxLength: number }

/**
 * The query to send for what the user typed, or null while there is nothing to ask. The backend refuses an empty query
 * and one over the limit, so the app never sends them: the longest allowed part of the text is searched.
 */
export function searchQuery(text: string, { maxLength, minLength }: SearchLimits): string | null {
  const trimmed = text.trim().slice(0, maxLength).trim()
  return trimmed.length >= minLength ? trimmed : null
}
