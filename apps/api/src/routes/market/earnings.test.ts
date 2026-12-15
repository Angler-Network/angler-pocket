import { readFileSync } from 'node:fs'

import { EARNINGS_TICKERS_MAX, earningsEventsSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../../app'
import { fixturesDir } from '../../demo/schema'
import { testConfig } from '../../../test-support/helpers'

const app = createApp(testConfig)
const recorded = JSON.parse(readFileSync(`${fixturesDir}earnings.json`, 'utf8')) as {
  asOf: string
  companies: { ticker: string }[]
}
const tickers = recorded.companies.map((company) => company.ticker)

const get = async (query: string) => app.request(`/earnings-events?tickers=${query}`)

describe('GET /earnings-events in demo mode', () => {
  it('serves the events under way at the recording, with a price that fits the move', async () => {
    const response = await get(tickers.join(','))
    expect(response.status).toBe(200)
    const result = earningsEventsSchema.parse(await response.json())
    expect(result.asOf).toBe(recorded.asOf)
    expect(result.events.map((event) => event.ticker).sort()).toEqual([...tickers].sort())
    for (const event of result.events) {
      expect(Date.parse(event.releasedAt)).toBeLessThanOrEqual(Date.parse(result.asOf))
      expect(Date.parse(event.endsAt)).toBeGreaterThan(Date.parse(result.asOf))
    }
    // The token price is the one at the recording time, so it is the price at the release moved by the move.
    const moved = result.events.filter((event) => event.moveSinceReleasePct !== null && event.token.priceUsd !== null)
    expect(moved.length).toBeGreaterThan(0)
    for (const event of moved) {
      const atRelease = event.priceAtReleaseUsd ?? 0
      expect(event.token.priceUsd).toBeCloseTo(atRelease * (1 + (event.moveSinceReleasePct ?? 0) / 100), 4)
    }
  })

  it.each([
    ['no tickers', ''],
    ['a ticker with a character that no ticker has', 'NVDA,$$'],
    ['a ticker that is too long', 'TOOLONGTICKER'],
    ['more tickers than the limit', Array.from({ length: EARNINGS_TICKERS_MAX + 1 }, (_, i) => `T${i}`).join(',')],
  ])('rejects %s', async (_name, query) => {
    expect((await get(query)).status).toBe(400)
  })
})
