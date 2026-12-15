import { swapRequestSchema, type SwapResponse } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import type { Config } from '../../core/config'
import type { LiveSources } from '../../wiring/live-sources'
import { createChain } from '../../swap/chain'
import type { StockGuard } from '../../stock-guard/guard'
import { createDemoSwapService } from '../../demo/swap-quote'
import { createJupiterClient } from '../../swap/jupiter'
import { createMintReader } from '../../swap/mint-info'
import { createStockMints } from '../../wiring/stock-mints'
import { SwapRefused } from '../../swap/refused'
import { createSwapService, type SwapService } from '../../swap/service'
import type { Fetch } from '../../core/upstream'
import { upstreamErrors } from '../errors'

const MAX_BODY_BYTES = 1024
const REFUSAL_STATUS = {
  invalid_swap: 400,
  unknown_mint: 400,
  unsupported_mint: 422,
  no_route: 422,
  price_impact_too_high: 422,
  insufficient_funds: 422,
  insufficient_sol: 422,
  route_refused: 422,
  busy: 429,
} as const

export function createSwapDeps(
  config: Config,
  sources: LiveSources | null,
  guard: StockGuard,
  fetchImpl: Fetch = fetch,
): SwapService {
  // Demo mode has no live sources: its swap is the recorded quote, with no transaction to sign.
  if (sources === null) return createDemoSwapService(config.swap)
  const { jupiterBaseUrl, jupiterApiKey, jupiterMaxCallsPerMinute, mintCacheSize } = config.swap
  return createSwapService({
    chain: createChain(config.solanaRpcUrl, config.rpcTimeoutMs, fetchImpl),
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
    guard,
  })
}

/** POST /swap: the quote and the unsigned transaction. The app signs and sends it through the wallet. */
export function swapRoutes(config: Config, swap: SwapService) {
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof SwapRefused) {
      if (error.retryAfterSeconds !== undefined) c.header('retry-after', String(error.retryAfterSeconds))
      // The reason is for the log of the backend: it is the program's own message, and the app gets the code only.
      if (error.reason !== undefined) console.warn(error.message)
      return c.json(
        { error: error.code, ...(error.quote === undefined ? {} : { quote: error.quote }) },
        REFUSAL_STATUS[error.code],
      )
    }
    return upstreamErrors(error, c)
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
