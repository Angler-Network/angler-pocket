import { describe, expect, it } from 'vitest'

import { address, routesWith } from '../testing'

const unreachable = () => Promise.reject(new Error('no upstream call expected'))

describe('portfolio routes', () => {
  it('rejects malformed input before any upstream call', async () => {
    const routes = routesWith(unreachable)
    expect((await routes.request('/portfolio/not-an-address')).status).toBe(400)
    expect((await routes.request(`/tokens/${address(1)}/ohlcv?timeframe=5y`)).status).toBe(400)
  })
})
