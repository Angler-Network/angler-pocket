import type { Config } from '../config'
import { fetchJson, type Fetch } from '../upstream'
import { anglerNewsItemSchema, anglerNewsPageSchema, type AnglerNewsItem } from './angler-schema'
import type { NewsSource } from './source'

const SERVICE = 'angler'

export function createAnglerClient(config: Config, fetchImpl: Fetch = fetch): NewsSource {
  const { baseUrl, apiKey } = config.angler
  if (apiKey === undefined) throw new Error('ANGLER_API_KEY is required for the live Angler client')

  return {
    async latest(symbol, limit): Promise<AnglerNewsItem[]> {
      const url = new URL('/v1/news', baseUrl)
      url.searchParams.set('coin', symbol)
      url.searchParams.set('limit', String(limit))
      const page = await fetchJson({
        fetchImpl,
        service: SERVICE,
        url,
        init: { headers: { Authorization: `Bearer ${apiKey}` } },
        schema: anglerNewsPageSchema,
        timeoutMs: config.upstreamTimeoutMs,
      })

      const items: AnglerNewsItem[] = []
      let skipped = 0
      for (const raw of page.items ?? []) {
        const parsed = anglerNewsItemSchema.safeParse(raw)
        if (parsed.success) items.push(parsed.data)
        else skipped += 1
      }
      if (skipped > 0) console.warn(`${SERVICE} news for ${symbol}: skipped ${skipped} invalid items`)
      return items
    },
  }
}
