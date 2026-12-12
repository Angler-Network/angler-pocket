import { stockSearchSchema, stockVenuesResponseSchema, type StockVenues } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'
import { UpstreamError } from '../upstream'
import { stocksRoutes } from './stocks'

const noSearch = { search: () => Promise.resolve([]) }
const noStock = () => Promise.resolve(null)
const VENUES: StockVenues = { venueCount: 2, volume24hUsd: 30, top: [{ name: 'Binance', volumeUsd: 20 }] }

describe('GET /stocks/:ticker/venues', () => {
  it('answers with the venues of the ticker, and with none for a ticker that has none', async () => {
    const venues = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA' ? VENUES : null))
    const routes = stocksRoutes(noSearch, venues, noStock)
    const found = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/NVDA/venues')).json())
    expect(found).toEqual({ ticker: 'NVDA', venues: VENUES })
    const none = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/BRK.B/venues')).json())
    expect(none).toEqual({ ticker: 'BRK.B', venues: null })
  })

  it('refuses what is not a ticker, and answers 502 when the read fails', async () => {
    const routes = stocksRoutes(noSearch, () => Promise.reject(new UpstreamError('coingecko', 'down')), noStock)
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

describe('GET /stocks/search in demo mode', () => {
  const app = createApp(testConfig)
  const search = async (query: string) =>
    stockSearchSchema.parse(await (await app.request(`/stocks/search?q=${encodeURIComponent(query)}`)).json()).results

  it('finds a stock by ticker, in any case, and by a part of the company name', async () => {
    const [byTicker] = await search('tsla')
    expect(byTicker).toMatchObject({ ticker: 'TSLA', onBoard: true })
    expect((await search('Tesla')).map((hit) => hit.ticker)).toContain('TSLA')
    expect(await search('no such company')).toEqual([])
  })

  it('refuses a missing or empty query', async () => {
    expect((await app.request('/stocks/search')).status).toBe(400)
    expect((await app.request('/stocks/search?q=%20')).status).toBe(400)
  })
})
