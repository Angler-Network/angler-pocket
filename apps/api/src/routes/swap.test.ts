import { describe, expect, it, vi } from 'vitest'

import { SwapRefused, type SwapRefusal } from '../swap/refused'
import { testConfig } from '../testing'
import { UpstreamError } from '../upstream'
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
