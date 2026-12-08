import { describe, expect, it, vi } from 'vitest'

import { SwapRefused } from '../swap/refused'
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
  it('answers with what the service built', async () => {
    const response = { transaction: 'AQID' }
    const swap = vi.fn(() => Promise.resolve(response as never))
    const res = await post(swapRoutes(testConfig, swap), body)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(response)
    expect(swap).toHaveBeenCalledWith(body)
  })

  it.each([{ ...body, amount: '-1' }, { ...body, side: 'hold' }, 'not json', { ...body, mint: 'NVDA' }])(
    'answers 400 invalid_swap for a bad request: %j',
    async (payload) => {
      const swap = vi.fn()
      const res = await post(swapRoutes(testConfig, swap), payload)
      expect(res.status).toBe(400)
      expect(await res.json()).toEqual({ error: 'invalid_swap' })
      expect(swap).not.toHaveBeenCalled()
    },
  )

  it('maps a refusal to a 4xx and an outage to 502', async () => {
    const refused = swapRoutes(testConfig, () => Promise.reject(new SwapRefused('no_route')))
    const noRoute = await post(refused, body)
    expect(noRoute.status).toBe(422)
    expect(await noRoute.json()).toEqual({ error: 'no_route' })

    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const down = swapRoutes(testConfig, () => Promise.reject(new UpstreamError('jupiter', 'down', 503)))
    const outage = await post(down, body)
    expect(outage.status).toBe(502)
    expect(await outage.json()).toEqual({ error: 'upstream_unavailable' })
  })

  it('says how long to wait when the backend is busy', async () => {
    const busy = swapRoutes(testConfig, () => Promise.reject(new SwapRefused('busy', 12)))
    const res = await post(busy, body)
    expect(res.status).toBe(429)
    expect(res.headers.get('retry-after')).toBe('12')
    expect(await res.json()).toEqual({ error: 'busy' })
  })

  it('refuses a large body', async () => {
    const res = await post(swapRoutes(testConfig, vi.fn()), { ...body, pad: 'x'.repeat(2000) })
    expect(res.status).toBe(413)
  })
})
