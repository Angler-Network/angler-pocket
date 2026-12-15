import type { z } from 'zod'

import type { Config } from '../core/config'
import { fetchJson, type Fetch } from '../core/upstream'
import { anglerNewsItemSchema, anglerNewsPageSchema, anglerTaggedItemSchema, type AnglerNewsItem } from './schema'
import type { NewsSource } from './source'

const SERVICE = 'angler'
export const NEWS_LANGUAGE = 'en'
// The largest page that Angler sends.
const PAGE_SIZE = 200

/** One page of the Angler list at `path` and the cursor of the next one. Items are validated one by one: an invalid one is skipped. */
export async function fetchAnglerPage<T>(
  config: Config,
  fetchImpl: Fetch,
  path: string,
  params: Record<string, string>,
  itemSchema: z.ZodType<T>,
): Promise<{ items: T[]; nextCursor: string | null }> {
  const { baseUrl, apiKey } = config.angler
  if (apiKey === undefined) throw new Error('ANGLER_API_KEY is required for the live Angler client')
  const url = new URL(path, baseUrl)
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const page = await fetchJson({
    fetchImpl,
    service: SERVICE,
    url,
    init: { headers: { Authorization: `Bearer ${apiKey}` } },
    schema: anglerNewsPageSchema,
    timeoutMs: config.upstreamTimeoutMs,
  })

  const items: T[] = []
  let skipped = 0
  for (const raw of page.items ?? []) {
    const parsed = itemSchema.safeParse(raw)
    if (parsed.success) items.push(parsed.data)
    else skipped += 1
  }
  if (skipped > 0) console.warn(`${SERVICE} news: skipped ${skipped} invalid items`)
  return { items, nextCursor: page.next_cursor ?? null }
}

/** One page of Angler news and the cursor of the next one. */
function fetchAnglerItems<T>(
  config: Config,
  fetchImpl: Fetch,
  params: Record<string, string>,
  itemSchema: z.ZodType<T>,
) {
  return fetchAnglerPage(config, fetchImpl, '/v1/news', params, itemSchema)
}

type PagesRequest<T> = {
  config: Config
  fetchImpl: Fetch
  /** The filters of the list, after the page size and the language. */
  params: Record<string, string>
  itemSchema: z.ZodType<T>
  maxPages: number
  /** The start of the warning when the pages run out before the window is read. */
  label: string
  /** Items that fail this are left out and do not count toward `limit`. */
  keep?: (item: T) => boolean
  /** Stops reading when this many items are kept; the last page may bring more. */
  limit?: number
}

/** The English news of a window, newest first, page by page along the cursor, at most `maxPages` pages. */
export async function fetchAnglerPages<T>({
  config,
  fetchImpl,
  params,
  itemSchema,
  maxPages,
  label,
  keep = () => true,
  limit = Number.POSITIVE_INFINITY,
}: PagesRequest<T>): Promise<T[]> {
  const items: T[] = []
  let cursor: string | null = null
  let page = 1
  for (; page <= maxPages && items.length < limit; page++) {
    const query: Record<string, string> = { limit: String(PAGE_SIZE), lang: NEWS_LANGUAGE, ...params }
    if (cursor !== null) query.cursor = cursor
    const result = await fetchAnglerItems(config, fetchImpl, query, itemSchema)
    items.push(...result.items.filter(keep))
    cursor = result.nextCursor
    if (cursor === null) return items
  }
  if (page > maxPages) {
    console.warn(`${label}: stopped at ${maxPages} pages of news, the window is not read to its start`)
  }
  return items
}

/** The language that Angler reports for the item is one that the app shows, or the title is translated to English. */
function isShown(item: AnglerNewsItem, languages: readonly string[]): boolean {
  if (item.lang === undefined || item.lang === null || languages.includes(item.lang.toLowerCase())) return true
  return (item.translations?.en?.title?.trim() ?? '') !== ''
}

/**
 * Angler lists an item under a coin when its text names the symbol, which a horoscope of Jupiter in Leo does for JUP. The
 * item is kept for the coin only when it has a tag for that coin that Angler is sure of, and is not a roundup: an item
 * with more coin tags than `maxCoinTags` is about none of them. The rest are counted.
 */
export function createAnglerClient(config: Config, fetchImpl: Fetch = fetch): NewsSource {
  if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required for the live Angler client')
  const { languages, minEntityConfidence, maxCoinTags } = config.news
  return {
    async latest(symbol, limit): Promise<AnglerNewsItem[]> {
      const page = await fetchAnglerItems(
        config,
        fetchImpl,
        { coin: symbol, limit: String(limit) },
        anglerTaggedItemSchema,
      )
      const wanted = symbol.toUpperCase()
      const shown = page.items.filter((item) => isShown(item, languages))
      const sure = shown.filter((item) =>
        item.entities.some((tag) => tag.symbol?.toUpperCase() === wanted && tag.confidence >= minEntityConfidence),
      )
      const about = sure.filter((item) => item.entities.length <= maxCoinTags)
      if (about.length < page.items.length)
        console.log(
          `angler news ${symbol}: ${page.items.length - shown.length} of ${page.items.length} items in another language, ` +
            `${shown.length - sure.length} not sure enough, ${sure.length - about.length} roundups with more than ${maxCoinTags} coin tags`,
        )
      // The parse of the plain item drops the tags, which only this filter reads.
      return about.map((item) => anglerNewsItemSchema.parse(item))
    },
  }
}
