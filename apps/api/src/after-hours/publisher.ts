import type { EquityNewsItem } from './equity-news'

/** The publisher of a story: the name Angler gives, else the site of its link ("reuters.com"), else none. */
export function publisherOf(item: Pick<EquityNewsItem, 'source_name' | 'url'>): string | null {
  const name = item.source_name?.trim()
  if (name) return name
  if (item.url === null || item.url === undefined) return null
  return new URL(item.url).hostname.replace(/^www\./, '') || null
}
