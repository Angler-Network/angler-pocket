import { describe, expect, it } from 'vitest'

import { createApp } from '../app'
import { address, testConfig } from '../testing'

describe('portfolio routes', () => {
  const app = createApp(testConfig)

  it('rejects malformed input before any upstream call', async () => {
    expect((await app.request('/portfolio/not-an-address')).status).toBe(400)
    expect((await app.request(`/tokens/${address(1)}/ohlcv?timeframe=5y`)).status).toBe(400)
  })
})
