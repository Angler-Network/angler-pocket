import type { z } from 'zod'

import type { Config } from '../config'
import { fetchJson, type Fetch } from '../core/upstream'
import {
  anglerNewsItemSchema,
  anglerNewsPageSchema,
  anglerTaggedItemSchema,
  type AnglerNewsItem,
} from './angler-schema'
import type { NewsSource } from './source'

const SERVICE = 'angler'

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
export function fetchAnglerItems<T>(
  config: Config,
  fetchImpl: Fetch,
  params: Record<string, string>,
  itemSchema: z.ZodType<T>,
) {
  return fetchAnglerPage(config, fetchImpl, '/v1/news', params, itemSchema)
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
