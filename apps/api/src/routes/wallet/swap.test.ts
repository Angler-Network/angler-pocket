import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../../core/token-types'
import { createStockGuard } from '../../stock-guard/guard'
import { createSwapService } from '../../swap/service'
import { fakeChain } from '../../../test-support/swap-transactions'
import { SwapRefused, type SwapRefusal } from '../../swap/refused'
import { testConfig } from '../../../test-support/helpers'
import { UpstreamError } from '../../core/upstream'
import { swapRoutes } from './swap'

const body = {
  taker: '11111111111111111111111111111111',
  mint: 'So11111111111111111111111111111111111111112',
  side: 'buy',
  amount: '10',
}

function post(app: ReturnType<typeof swapRoutes>, payload: unknown) {
  return app.request('/swap', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  })
}

describe('POST /swap', () => {
  it.each([{ ...body, amount: '-1' }, { ...body, side: 'hold' }, 'not json', { ...body, mint: 'NVDA' }])(
    'answers 400 invalid_swap, and builds nothing, for a bad request: %j',
    async (payload) => {
      const swap = vi.fn()
      const res = await post(swapRoutes(testConfig, swap), payload)
      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: 'invalid_swap' })
      expect(swap).not.toHaveBeenCalled()
    },
  )

  // The app shows a different message for each code, so the code and the status must reach it.
  it.each<[SwapRefusal, number]>([
    ['unknown_mint', 400],
    ['unsupported_mint', 422],
    ['no_route', 422],
    ['price_impact_too_high', 422],
    ['busy', 429],
  ])('answers a refusal %s with %i, and how long to wait when busy', async (code, status) => {
    const res = await post(
      swapRoutes(testConfig, () => Promise.reject(new SwapRefused(code, 12))),
      body,
    )
    expect(res.status).toBe(status)
    expect(await res.json()).toEqual({ error: code })
    expect(res.headers.get('retry-after')).toBe('12')
  })

  it('sends the quote with the refusal of a wallet that cannot pay', async () => {
    const quote = {
      spendMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
      receiveMint: 'So11111111111111111111111111111111111111112',
      spendAmount: 5,
      receiveAmount: 0.03,
      minReceiveAmount: 0.029,
      slippageBps: 50,
      priceImpactPct: 0.1,
      highPriceImpact: false,
      route: ['Raydium'],
    }
    const res = await post(
      swapRoutes(testConfig, () => Promise.reject(new SwapRefused('insufficient_funds', undefined, undefined, quote))),
      body,
    )
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'insufficient_funds', quote })
  })

  it('answers 502 when a service is down', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const down = swapRoutes(testConfig, () => Promise.reject(new UpstreamError('jupiter', 'down', 503)))
    const res = await post(down, body)
    expect(res.status).toBe(502)
    expect(await res.json()).toEqual({ error: 'upstream_unavailable' })
  })
})

// JNJ on 11 December 2026: a $1.78 pool priced a $259 stock at $1,918. The whole path, from the route to the code the app reads.
describe('POST /swap of a stock with no reliable price', () => {
  const JNJ = 'XsGVi5eo1Dh2zUpic4qACcjuWGjNv8GCt3dm5XcX6Dn'
  const jnj = (reserve: number): TokenSnapshot => ({
    mint: JNJ,
    symbol: 'JNJx',
    name: null,
    logoUrl: null,
    priceUsd: 1918.86,
    rawPriceUsd: 1918.86 * 1.0231299904240583,
    multiplier: 1.0231299904240583,
    multiplierSource: 'token-2022 scaledUiAmountConfig',
    change24hPct: null,
    reserveUsd: null,
    topPoolAddress: null,
    topPoolReserveUsd: reserve,
  })
  const coingecko = () => Promise.resolve(new Map([[JNJ, 259.17]]))

  it.each([
    [
      'the pool is under the floor',
      () => Promise.resolve(new Map([[JNJ, jnj(1.8078)]])),
      coingecko,
      422,
      'unsupported_mint',
    ],
    [
      'the pool is deep but far from Coingecko',
      () => Promise.resolve(new Map([[JNJ, jnj(50_000)]])),
      coingecko,
      422,
      'unsupported_mint',
    ],
    ['the snapshot cannot be read', () => Promise.resolve(new Map()), coingecko, 502, 'upstream_unavailable'],
    [
      'the reference price cannot be read',
      () => Promise.resolve(new Map([[JNJ, jnj(50_000)]])),
      () => Promise.reject(new Error('coingecko answered 429')),
      502,
      'upstream_unavailable',
    ],
  ])(
    'refuses when %s, before it asks the router for a quote',
    async (_name, snapshots, referencePrices, status, code) => {
      const getOrder = vi.fn()
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const swap = createSwapService({
        chain: fakeChain().chain,
        jupiter: { getOrder },
        readMint: () => Promise.resolve({ decimals: 6, multiplier: '1' }),
        settings: testConfig.swap,
        stockMints: { has: () => Promise.resolve(true) },
        guard: createStockGuard({ snapshots, referencePrices }, testConfig.afterHours),
      })
      const res = await post(swapRoutes(testConfig, swap), { ...body, mint: JNJ })
      expect(res.status).toBe(status)
      expect(await res.json()).toEqual({ error: code })
      expect(getOrder).not.toHaveBeenCalled()
      warn.mockRestore()
    },
  )
})
