import { readFileSync } from 'node:fs'

import {
  afterHoursFeedSchema,
  earningsEventsSchema,
  ohlcvCandleSchema,
  ohlcvTimeframeSchema,
} from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../../app'
import { fixturesDir } from '../../demo/schema'
import { testConfig } from '../../../test-support/helpers'

const app = createApp(testConfig)

async function charts(mint: string) {
  return Promise.all(
    ohlcvTimeframeSchema.options.map(async (timeframe) => {
      const response = await app.request(`/tokens/${mint}/ohlcv?timeframe=${timeframe}`)
      return {
        timeframe,
        status: response.status,
        candles: response.status === 200 ? ohlcvCandleSchema.array().parse(await response.json()) : [],
      }
    }),
  )
}

// Someone trying the app opens the story of any token of the feed, and the token of the earnings night, in demo mode: the chart has to be
// there. A token whose pool has no price (priceUsd null) has no chart, live and in the demo alike.
describe('the price chart in demo mode', () => {
  it('has candles for every timeframe of every priced token of the feed, per UI token like its price', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    const tokens = new Map(feed.items.map((item) => [item.token.mint, item.token]))
    const priced = [...tokens.values()].filter((token) => token.priceUsd !== null)
    expect(priced.length).toBeGreaterThanOrEqual(3)
    expect(priced.some((token) => token.multiplier !== 1)).toBe(true)

    for (const token of priced) {
      for (const { timeframe, status, candles } of await charts(token.mint)) {
        expect(status, `${token.symbol} ${timeframe}`).toBe(200)
        expect(candles.length, `${token.symbol} ${timeframe}`).toBeGreaterThan(1)
        // The last candle sits near the price of the token: a chart that ignored the multiplier would be off by it.
        const last = candles.at(-1)?.close ?? 0
        expect(Math.abs(last / (token.priceUsd ?? 1) - 1), `${token.symbol} ${timeframe}`).toBeLessThan(0.05)
      }
    }
  })

  it('has the chart of the token of every earnings event that has a price', async () => {
    const recorded = JSON.parse(readFileSync(`${fixturesDir}earnings.json`, 'utf8')) as {
      companies: { ticker: string }[]
    }
    const tickers = recorded.companies.map((company) => company.ticker).join(',')
    const events = earningsEventsSchema.parse(await (await app.request(`/earnings-events?tickers=${tickers}`)).json())
    expect(events.events.length).toBeGreaterThan(0)
    for (const { token } of events.events.filter((event) => event.token.priceUsd !== null)) {
      for (const { timeframe, status } of await charts(token.mint))
        expect(status, `${token.symbol} ${timeframe}`).toBe(200)
    }
  })
})
