import { anglerNewsPageSchema, type AnglerNewsItem } from './angler-schema'
import type { NewsSource } from './source'

const REQUEST_TIMEOUT_MS = 10_000

export class AnglerError extends Error {
  constructor(readonly status: number) {
    super(`angler responded with status ${status}`)
  }
}

type ClientOptions = { baseUrl: string; apiKey: string; fetchImpl?: typeof fetch }

export function createAnglerClient({ baseUrl, apiKey, fetchImpl = fetch }: ClientOptions): NewsSource {
  return {
    async latest(symbol, limit): Promise<AnglerNewsItem[]> {
      const url = new URL('/v1/news', baseUrl)
      url.searchParams.set('coin', symbol)
      url.searchParams.set('limit', String(limit))
      const response = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${apiKey}` },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
      if (!response.ok) throw new AnglerError(response.status)
      return anglerNewsPageSchema.parse(await response.json()).items ?? []
    },
  }
}
