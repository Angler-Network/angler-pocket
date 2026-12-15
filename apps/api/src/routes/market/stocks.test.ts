import {
  boardSchema,
  nextOpenSchema,
  stockSearchSchema,
  stockVenuesResponseSchema,
  stockVersionsSchema,
  versionComparisonSchema,
  type StockVenues,
} from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { testConfig } from '../../../test-support/helpers'
import { UpstreamError } from '../../core/upstream'
import { stocksRoutes } from './stocks'

const noNextOpen = () => Promise.resolve(null)
const noComparison = () => Promise.resolve(null)
const noSearch = { search: () => Promise.resolve([]) }
const noStock = () => Promise.resolve(null)
const noVersions = () => Promise.resolve(null)
const VENUES: StockVenues = { venueCount: 2, volume24hUsd: 30, top: [{ name: 'Binance', volumeUsd: 20 }] }

describe('GET /stocks/:ticker/venues', () => {
  it('answers with the venues of the ticker, and with none for a ticker that has none', async () => {
    const venues = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA' ? VENUES : null))
    const routes = stocksRoutes({
      search: noSearch,
      venues,
      stockOf: noStock,
      versions: noVersions,
      nextOpen: noNextOpen,
      comparison: noComparison,
    })
    const found = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/NVDA/venues')).json())
    expect(found).toEqual({ ticker: 'NVDA', venues: VENUES })
    const none = stockVenuesResponseSchema.parse(await (await routes.request('/stocks/BRK.B/venues')).json())
    expect(none).toEqual({ ticker: 'BRK.B', venues: null })
  })

  it('refuses what is not a ticker, and answers 502 when the read fails', async () => {
    const routes = stocksRoutes({
      search: noSearch,
      venues: () => Promise.reject(new UpstreamError('coingecko', 'down')),
      stockOf: noStock,
      versions: noVersions,
      nextOpen: noNextOpen,
      comparison: noComparison,
    })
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

describe('GET /stocks/:ticker/versions', () => {
  it('answers with the versions of the ticker, 404 for a ticker with none, and 400 for what is not a ticker', async () => {
    const found = { ticker: 'NVDA', referencePriceUsd: 130, versions: [] }
    const routes = stocksRoutes({
      search: noSearch,
      venues: () => Promise.resolve(null),
      stockOf: noStock,
      versions: (ticker) => Promise.resolve(ticker === 'NVDA' ? found : null),
      nextOpen: noNextOpen,
      comparison: noComparison,
    })
    expect(stockVersionsSchema.parse(await (await routes.request('/stocks/NVDA/versions')).json())).toEqual(found)
    const unknown = await routes.request('/stocks/ZZZZ/versions')
    expect([unknown.status, await unknown.json()]).toEqual([404, { error: 'unknown_ticker' }])
    expect((await routes.request('/stocks/not-a-ticker!/versions')).status).toBe(400)
  })

  it('answers from the recording in demo mode: the tokens of the ticker with their pool price and no volume or gap', async () => {
    const board = (await (await createApp(testConfig).request('/after-hours/board')).json()) as {
      items: { ticker: string }[]
    }
    const ticker = board.items[0]?.ticker ?? ''
    const response = await createApp(testConfig).request(`/stocks/${ticker}/versions`)
    const answer = stockVersionsSchema.parse(await response.json())
    expect(answer.versions.length).toBeGreaterThan(0)
    expect(answer.referencePriceUsd).toBeNull()
    expect(answer.versions.every((version) => version.gapPct === null && version.volume24hUsd === null)).toBe(true)
  })
})

describe('GET /stocks/:ticker/comparison', () => {
  const closed = { status: 'closed', ticker: 'NVDA', reason: 'candle_missing' } as const
  const routesWith = (comparison: Parameters<typeof stocksRoutes>[0]['comparison']) =>
    stocksRoutes({
      search: noSearch,
      venues: () => Promise.resolve(null),
      stockOf: noStock,
      versions: noVersions,
      nextOpen: noNextOpen,
      comparison,
    })

  it('answers with the comparison since the headline, 404 for a ticker with none, and 400 for a bad ticker or time', async () => {
    const since = '2026-12-13T12:05:00.000Z'
    const comparison = vi.fn((ticker: string) => Promise.resolve(ticker === 'NVDA' ? closed : null))
    const routes = routesWith(comparison)
    const answer = await routes.request(`/stocks/NVDA/comparison?since=${since}`)
    expect(versionComparisonSchema.parse(await answer.json())).toEqual(closed)
    expect(comparison).toHaveBeenCalledWith('NVDA', new Date(since))
    const unknown = await routes.request(`/stocks/ZZZZ/comparison?since=${since}`)
    expect([unknown.status, await unknown.json()]).toEqual([404, { error: 'unknown_ticker' }])
    expect((await routes.request(`/stocks/not-a-ticker!/comparison?since=${since}`)).status).toBe(400)
    for (const bad of ['', '?since=yesterday', '?since=2026-12-13']) {
      const refused = await routes.request(`/stocks/NVDA/comparison${bad}`)
      expect([refused.status, await refused.json()]).toEqual([400, { error: 'invalid_since' }])
    }
  })
})

describe('GET /stocks/:ticker/next-open', () => {
  it('refuses what is not a ticker and answers 404 for a stock that is not on the board', async () => {
    const routes = stocksRoutes({
      search: noSearch,
      venues: () => Promise.resolve(null),
      stockOf: noStock,
      versions: noVersions,
      nextOpen: noNextOpen,
      comparison: noComparison,
    })
    expect((await routes.request('/stocks/not-a-ticker!/next-open')).status).toBe(400)
    const missing = await routes.request('/stocks/NVDA/next-open')
    expect(missing.status).toBe(404)
    expect(await missing.json()).toEqual({ error: 'not_on_board' })
  })

  it('answers in demo mode as of the recording, with an empty track record', async () => {
    const app = createApp(testConfig)
    const board = boardSchema.parse(await (await app.request('/after-hours/board')).json())
    const first = board.items[0]
    expect(first).toBeDefined()
    const response = await app.request(`/stocks/${first?.ticker}/next-open`)
    expect(response.status).toBe(200)
    const answer = nextOpenSchema.parse(await response.json())
    expect(answer).toMatchObject({ ticker: first?.ticker, asOf: board.asOf })
    expect(answer.trackRecord.all.n).toBe(0)
    expect(answer.trackRecord.ticker).toEqual({ n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null })
  })
})
