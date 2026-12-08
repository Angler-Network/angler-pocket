import { swapRequestSchema, type SwapResponse } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import type { Config } from '../config'
import type { LiveSources } from '../sources'
import { createJupiterClient } from '../swap/jupiter'
import { createMintReader } from '../swap/mint-info'
import { createStockMints } from '../swap/stock-mints'
import { SwapRefused } from '../swap/refused'
import { createSwapService, type SwapService } from '../swap/service'
import { UpstreamError, type Fetch } from '../upstream'

const MAX_BODY_BYTES = 1024
const REFUSAL_STATUS = {
  invalid_swap: 400,
  unknown_mint: 400,
  unsupported_mint: 422,
  no_route: 422,
  price_impact_too_high: 422,
  busy: 429,
} as const

export function createSwapDeps(config: Config, sources: LiveSources | null, fetchImpl: Fetch = fetch): SwapService {
  const { jupiterBaseUrl, jupiterApiKey, jupiterMaxCallsPerMinute, mintCacheSize } = config.swap
  return createSwapService({
    jupiter: createJupiterClient(
      {
        baseUrl: jupiterBaseUrl,
        apiKey: jupiterApiKey,
        timeoutMs: config.upstreamTimeoutMs,
        maxCallsPerMinute: jupiterMaxCallsPerMinute,
      },
      fetchImpl,
    ),
    readMint: createMintReader(
      { url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs, cacheSize: mintCacheSize },
      fetchImpl,
    ),
    settings: config.swap,
    stockMints: createStockMints(sources),
  })
}

/** POST /swap: the quote and the unsigned transaction. The app signs and sends it through the wallet. */
export function swapRoutes(config: Config, swap: SwapService) {
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof SwapRefused) {
      if (error.retryAfterSeconds !== undefined) c.header('retry-after', String(error.retryAfterSeconds))
      return c.json({ error: error.code }, REFUSAL_STATUS[error.code])
    }
    if (error instanceof UpstreamError) {
      console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
      return c.json({ error: 'upstream_unavailable' }, 502)
    }
    throw error
  })

  routes.post(
    '/swap',
    bodyLimit({ maxSize: MAX_BODY_BYTES, onError: (c) => c.json({ error: 'invalid_swap' }, 413) }),
    async (c) => {
      const request = swapRequestSchema.safeParse(await c.req.json().catch(() => undefined))
      if (!request.success) return c.json({ error: 'invalid_swap' }, 400)
      return c.json<SwapResponse>(await swap(request.data))
    },
  )

  return routes
}
