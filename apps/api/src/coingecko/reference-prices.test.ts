import { describe, expect, it, vi } from 'vitest'

import { testConfig } from '../testing'
import { buildTickerMap } from '../ticker-map/build'
import { samples } from '../ticker-map/samples'
import { createRwaReference } from './reference-prices'
import { rwaSamples } from './samples'

const coins = samples.map(({ id, symbol, name, image }) => ({ id, symbol, name, image }))
const mints = new Map(samples.flatMap((coin) => (coin.solanaMint ? [[coin.id, coin.solanaMint] as const] : [])))
const map = buildTickerMap(coins, mints, new Date('2026-12-12T00:00:00Z'))
const tickerMap = { get: () => Promise.resolve(map) }

const priceOf = (id: string) => rwaSamples.markets.find((row) => row.id === id)?.tokenized_market_data.current_price
const NVDA_MINT = samples.find((coin) => coin.id === 'nvidia-xstock')?.solanaMint ?? ''
const BRK_MINT = samples.find((coin) => coin.id === 'berkshire-hathaway-xstock')?.solanaMint ?? ''

function fakeClient(list = rwaSamples.list) {
  const prices = new Map(rwaSamples.markets.map((row) => [row.id, row.tokenized_market_data.current_price ?? 0]))
  return {
    rwaList: vi.fn(() => Promise.resolve(list)),
    rwaPrices: vi.fn((ids: readonly string[]) =>
      Promise.resolve(new Map(ids.flatMap((id) => (prices.has(id) ? [[id, prices.get(id) ?? 0] as const] : [])))),
    ),
    rwaTickers: vi.fn(() => Promise.resolve(rwaSamples.tickers.tickers)),
  }
}

describe('the all-venue reference price', () => {
  it('is the Coingecko RWA price of the ticker of each mint, in one request, kept for the cache time', async () => {
    const client = fakeClient()
    const { prices } = createRwaReference(testConfig, client, tickerMap)
    // `BRK.B` is the dotted symbol of the RWA, and the mint comes from the `.bx` xStock.
    const expected = new Map([
      [NVDA_MINT, priceOf('nvidia')],
      [BRK_MINT, priceOf('berkshire-hathaway')],
    ])
    expect(await prices([NVDA_MINT, BRK_MINT, 'a mint that is no stock'])).toEqual(expected)
    expect(await prices([NVDA_MINT, BRK_MINT])).toEqual(expected)
    expect(client.rwaList).toHaveBeenCalledTimes(1)
    expect(client.rwaPrices).toHaveBeenCalledTimes(1)
    expect(client.rwaPrices.mock.calls[0]?.[0]).toEqual(['nvidia', 'berkshire-hathaway'])
  })

  // A symbol that two stocks share cannot say which price it is: no reference, and the depth of the pool decides alone.
  it.each([
    [
      'a commodity with the same symbol',
      { id: 'fake-nvda-futures', symbol: 'nvda', asset_type: 'commodity' },
      priceOf('nvidia'),
    ],
    ['a second stock with the same symbol', { id: 'fake-nvda-adr', symbol: 'nvda', asset_type: 'stock' }, undefined],
  ])('is not confused by %s', async (_name, other, expected) => {
    const client = fakeClient([...rwaSamples.list, other])
    const found = await createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT])
    expect(found.get(NVDA_MINT)).toBe(expected)
  })

  it('throws when Coingecko fails, so the guard can tell a failed read from a stock with no price', async () => {
    const client = { ...fakeClient(), rwaPrices: vi.fn(() => Promise.reject(new Error('coingecko answered 429'))) }
    await expect(createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT])).rejects.toThrow('429')
  })
})

describe('the venues of a stock', () => {
  it('are read once for the cache time, and only for a stock that is on the map', async () => {
    const client = fakeClient()
    const { venues } = createRwaReference(testConfig, client, tickerMap)
    const nvda = await venues('NVDA')
    expect(nvda?.top[0]?.name).toBeTruthy()
    expect(await venues('NVDA')).toBe(nvda)
    expect(await venues('ZZZZ')).toBeNull()
    expect(client.rwaTickers).toHaveBeenCalledTimes(1)
  })

  it('are null, not an error, when the plan of the key cannot read them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const client = { ...fakeClient(), rwaTickers: vi.fn(() => Promise.reject(new Error('coingecko answered 401'))) }
    expect(await createRwaReference(testConfig, client, tickerMap).venues('NVDA')).toBeNull()
    warn.mockRestore()
  })
})
