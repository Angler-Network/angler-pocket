import { describe, expect, it, vi } from 'vitest'

import { address, jsonResponse, requestUrl, routesWith } from '../testing'

const unreachable = () => Promise.reject(new Error('no upstream call expected'))

describe('portfolio routes', () => {
  it('rejects malformed input before any upstream call', async () => {
    const routes = routesWith(unreachable)
    expect((await routes.request('/portfolio/not-an-address')).status).toBe(400)
    expect((await routes.request(`/tokens/${address(1)}/ohlcv?timeframe=5y`)).status).toBe(400)
  })

  it('answers 502, not 404, when Coingecko fails during the pool lookup', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const routes = routesWith(() => Promise.resolve(jsonResponse({}, 401)))
    expect((await routes.request(`/tokens/${address(1)}/ohlcv`)).status).toBe(502)
    warn.mockRestore()
  })

  it('answers 404 when Coingecko knows no pool for the mint', async () => {
    const empty = { data: { attributes: { token_prices: {} } } }
    const routes = routesWith((input) =>
      Promise.resolve(jsonResponse(requestUrl(input).pathname.includes('token_price') ? empty : { data: [] })),
    )
    expect((await routes.request(`/tokens/${address(1)}/ohlcv`)).status).toBe(404)
  })
})
