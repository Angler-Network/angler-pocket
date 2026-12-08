import { describe, expect, it, vi } from 'vitest'

import { testConfig } from '../testing'
import { ALL_ISSUERS_CATEGORY, ISSUER_CATEGORIES } from './rules'
import { findTokens } from './build'
import { createTickerMap } from './service'
import { samples } from './samples'

const MINUTE_MS = 60_000

function fakeClient() {
  const coins = samples.map(({ id, symbol, name, image }) => ({ id, symbol, name, image }))
  const mints = new Map(samples.flatMap((coin) => (coin.solanaMint ? [[coin.id, coin.solanaMint] as const] : [])))
  return {
    categoryCoins: vi.fn((category: string) =>
      Promise.resolve(coins.filter((coin) => samples.find((s) => s.id === coin.id)?.categories.includes(category))),
    ),
    solanaMints: vi.fn(() => Promise.resolve(mints)),
  }
}

describe('ticker map service', () => {
  it('reads every tokenized stock category once and joins the coins that are in several', async () => {
    const client = fakeClient()
    const map = await createTickerMap(testConfig, client).get()
    expect(client.categoryCoins.mock.calls.map(([category]) => category)).toEqual([
      ALL_ISSUERS_CATEGORY,
      ...ISSUER_CATEGORIES,
    ])
    expect(map.stats.coins).toBe(13)
    expect(findTokens(map, 'NVDA').map((row) => row.issuer)).toContain('xstocks-ecosystem')
  })

  it('serves the cached map for the configured time, then builds it again', async () => {
    const client = fakeClient()
    let now = Date.parse('2026-12-08T12:00:00Z')
    const service = createTickerMap(testConfig, client, () => now)

    const first = await service.get()
    now += (testConfig.tickerMap.ttlSeconds - 1) * 1000
    expect(await service.get()).toBe(first)
    expect(client.solanaMints).toHaveBeenCalledTimes(1)

    now += MINUTE_MS
    expect(await service.get()).not.toBe(first)
    expect(client.solanaMints).toHaveBeenCalledTimes(2)
  })

  it('shares one build between requests that arrive together, and does not cache a failure', async () => {
    const client = fakeClient()
    client.solanaMints.mockRejectedValueOnce(new Error('down'))
    const service = createTickerMap(testConfig, client)
    await expect(service.get()).rejects.toThrow('down')
    await Promise.all([service.get(), service.get()])
    expect(client.solanaMints).toHaveBeenCalledTimes(2)
  })
})
