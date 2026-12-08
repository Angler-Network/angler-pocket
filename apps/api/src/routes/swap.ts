import { swapRequestSchema, type SwapResponse } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

import type { Config } from '../config'
import { createJupiterClient } from '../swap/jupiter'
import { createMintDecimals } from '../swap/mint-decimals'
import { SwapRefused } from '../swap/refused'
import { createSwapService, type SwapService } from '../swap/service'
import { UpstreamError, type Fetch } from '../upstream'

const MAX_BODY_BYTES = 1024
const REFUSAL_STATUS = { invalid_swap: 400, unknown_mint: 400, no_route: 422, price_impact_too_high: 422 } as const

export function createSwapDeps(config: Config, fetchImpl: Fetch = fetch): SwapService {
  const { jupiterBaseUrl, jupiterApiKey } = config.swap
  return createSwapService({
    jupiter: createJupiterClient(
      { baseUrl: jupiterBaseUrl, apiKey: jupiterApiKey, timeoutMs: config.upstreamTimeoutMs },
      fetchImpl,
    ),
    decimalsOf: createMintDecimals({ url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs }, fetchImpl),
    settings: config.swap,
  })
}

/** POST /swap: the quote and the unsigned transaction. The app signs and sends it through the wallet. */
export function swapRoutes(config: Config, swap: SwapService = createSwapDeps(config)) {
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof SwapRefused) return c.json({ error: error.code }, REFUSAL_STATUS[error.code])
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
