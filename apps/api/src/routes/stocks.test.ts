import type { StockVenues } from '@angler-pocket/shared'
import { stockVenuesResponseSchema } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'
import { UpstreamError } from '../upstream'
import { stocksRoutes } from './stocks'

const VENUES: StockVenues = { venueCount: 2, volume24hUsd: 30, top: [{ name: 'Binance', volumeUsd: 20 }] }

describe('GET /stocks/:ticker/venues', () => {
  it('answers with the venues of the ticker, and with none for a ticker that has none', async () => {
    const venues = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA' ? VENUES : null))
    const routes = stocksRoutes(venues)
    const found = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/NVDA/venues')).json())
    expect(found).toEqual({ ticker: 'NVDA', venues: VENUES })
    const none = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/BRK.B/venues')).json())
    expect(none).toEqual({ ticker: 'BRK.B', venues: null })
  })

  it('refuses what is not a ticker, and answers 502 when the read fails', async () => {
    const routes = stocksRoutes(() => Promise.reject(new UpstreamError('coingecko', 'down')))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect((await routes.request('/stocks/not-a-ticker!/venues')).status).toBe(400)
    expect((await routes.request('/stocks/NVDA/venues')).status).toBe(502)
    warn.mockRestore()
  })

  it('has no venues in demo mode: the recording has none', async () => {
    const response = await createApp(testConfig).request('/stocks/NVDA/venues')
    expect(stockVenuesResponseSchema.parse(await response.json())).toEqual({ ticker: 'NVDA', venues: null })
  })
})
