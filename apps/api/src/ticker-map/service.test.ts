import { describe, expect, it, vi } from 'vitest'

import { coingeckoCalls, withOrigin } from '../coingecko/usage'
import { testConfig } from '../../test-support/helpers'
import { findTokens } from './build'
import { TOKENIZED_STOCK_CATEGORIES } from './rules'
import { createTickerMap } from './service'
import { samples } from '../../test-support/samples/ticker-map'
import { MS_PER_MINUTE } from '../core/time'

const TTL_MS = testConfig.tickerMap.ttlSeconds * 1000

function fakeClient() {
  const coins = samples.map(({ id, symbol, name, image }) => ({ id, symbol, name, image }))
  const mints = new Map(samples.flatMap((coin) => (coin.solanaMint ? [[coin.id, coin.solanaMint] as const] : [])))
  return {
    categoryCoins: vi.fn<(category: string) => Promise<typeof coins>>(() => Promise.resolve(coins)),
    solanaMints: vi.fn(() => Promise.resolve(mints)),
  }
}

describe('ticker map service', () => {
  it('reads every tokenized stock category once and counts a coin of several categories once', async () => {
    const client = fakeClient()
    const map = await createTickerMap(testConfig, client).get()
    expect(client.categoryCoins.mock.calls.map(([category]) => category)).toEqual(TOKENIZED_STOCK_CATEGORIES)
    expect(map.stats.coins).toBe(samples.length)
    expect(findTokens(map, 'NVDA')).not.toHaveLength(0)
  })

  it('serves the cached map for the configured time', async () => {
    const client = fakeClient()
    let now = Date.parse('2026-12-08T12:00:00Z')
    const service = createTickerMap(testConfig, client, () => now)

    const first = await service.get()
    now += TTL_MS - 1000
    expect(await service.get()).toBe(first)
    expect(client.solanaMints).toHaveBeenCalledTimes(1)
  })

  it('serves the old map while it builds a new one after the time', async () => {
    const client = fakeClient()
    let now = Date.parse('2026-12-08T12:00:00Z')
    const service = createTickerMap(testConfig, client, () => now)

    const first = await service.get()
    now += TTL_MS + MS_PER_MINUTE
    expect(await service.get()).toBe(first)
    await vi.waitFor(() => {
      expect(client.solanaMints).toHaveBeenCalledTimes(2)
    })
    await vi.waitFor(async () => {
      expect(await service.get()).not.toBe(first)
    })
  })

  it('keeps the last good map when a rebuild fails, and tries again only after the time', async () => {
    const client = fakeClient()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let now = Date.parse('2026-12-08T12:00:00Z')
    const service = createTickerMap(testConfig, client, () => now)
    const first = await service.get()

    client.solanaMints.mockRejectedValueOnce(new Error('down'))
    now += TTL_MS + MS_PER_MINUTE
    await service.get()
    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalled()
    })
    expect(await service.get()).toBe(first)
    expect(client.solanaMints).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })

  it('shares one build between requests that arrive together, and does not cache a first failure', async () => {
    const client = fakeClient()
    client.solanaMints.mockRejectedValueOnce(new Error('down'))
    const service = createTickerMap(testConfig, client)
    await expect(service.get()).rejects.toThrow('down')
    await Promise.all([service.get(), service.get()])
    expect(client.solanaMints).toHaveBeenCalledTimes(2)
  })

  it('counts the calls of a refresh that a request started for the map, not for that request', async () => {
    const client = fakeClient()
    client.solanaMints.mockImplementation(() => {
      coingeckoCalls.record('/coins/list')
      return Promise.resolve(new Map<string, string>())
    })
    let now = Date.parse('2026-12-08T12:00:00Z')
    const service = createTickerMap(testConfig, client, () => now)
    coingeckoCalls.take()

    await withOrigin('GET /after-hours', () => service.get())
    now += TTL_MS + MS_PER_MINUTE
    await withOrigin('GET /earnings-events', () => service.get())
    await vi.waitFor(() => {
      expect(client.solanaMints).toHaveBeenCalledTimes(2)
    })
    expect(Object.fromEntries(coingeckoCalls.take().byOrigin)).toEqual({ 'ticker-map': 2 })
  })
})
