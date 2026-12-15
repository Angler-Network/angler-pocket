import { ohlcvCandleSchema, portfolioSchema } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { loadDataset } from '../../demo/load'
import { fixturesDir } from '../../demo/schema'
import { address, jsonResponse, requestUrl, routesWith, testConfig } from '../../../test-support/helpers'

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

describe('portfolio routes in demo mode, without a Coingecko key', () => {
  const app = createApp({ ...testConfig, coingecko: { ...testConfig.coingecko, apiKey: undefined } })
  const { wallet } = loadDataset(fixturesDir)

  it('prices the recorded sample wallet, and any other address gets the same demo portfolio', async () => {
    expect(wallet).not.toBeNull()
    for (const address of [wallet?.wallet, '11111111111111111111111111111111']) {
      const response = await app.request(`/portfolio/${address}`)
      expect(response.status).toBe(200)
      const portfolio = portfolioSchema.parse(await response.json())
      expect(portfolio.wallet).toBe(address)
      expect(portfolio.totalValueUsd).toBeGreaterThan(0)
      expect(portfolio.holdings.every((holding) => holding.priceUsd !== null)).toBe(true)
    }
  })

  it('serves 24h candles for a token of the sample wallet at their recorded times, not moved by the clock', async () => {
    const mint = wallet?.balances[0]?.mint
    const read = async () => {
      const response = await app.request(`/tokens/${mint}/ohlcv?timeframe=24h`)
      expect(response.status).toBe(200)
      return ohlcvCandleSchema.array().parse(await response.json())
    }
    const first = await read()
    expect(first.length).toBeGreaterThan(10)
    expect(first.at(-1)?.time).toBeLessThanOrEqual(Date.now() / 1000)
    vi.useFakeTimers({ now: Date.now() + 3600_000, toFake: ['Date'] })
    try {
      expect(await read()).toEqual(first)
    } finally {
      vi.useRealTimers()
    }
  })

  it('answers 404 for a mint without a recording', async () => {
    expect((await app.request('/tokens/11111111111111111111111111111111/ohlcv')).status).toBe(404)
  })
})
