import type { z } from 'zod'

import type { Config } from '../config'
import { fetchJson, type Fetch } from '../upstream'
import { anglerNewsItemSchema, anglerNewsPageSchema, type AnglerNewsItem } from './angler-schema'
import type { NewsSource } from './source'

const SERVICE = 'angler'

/** One page of Angler news and the cursor of the next one. Items are validated one by one: an invalid one is skipped. */
export async function fetchAnglerItems<T>(
  config: Config,
  fetchImpl: Fetch,
  params: Record<string, string>,
  itemSchema: z.ZodType<T>,
): Promise<{ items: T[]; nextCursor: string | null }> {
  const { baseUrl, apiKey } = config.angler
  if (apiKey === undefined) throw new Error('ANGLER_API_KEY is required for the live Angler client')
  const url = new URL('/v1/news', baseUrl)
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

export function createAnglerClient(config: Config, fetchImpl: Fetch = fetch): NewsSource {
  if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required for the live Angler client')
  return {
    async latest(symbol, limit): Promise<AnglerNewsItem[]> {
      const page = await fetchAnglerItems(
        config,
        fetchImpl,
        { coin: symbol, limit: String(limit) },
        anglerNewsItemSchema,
      )
      return page.items
    },
  }
}
