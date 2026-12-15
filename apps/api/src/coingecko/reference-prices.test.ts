import { describe, expect, it, vi } from 'vitest'

import { address, testConfig } from '../../test-support/helpers'
import { buildTickerMap } from '../ticker-map/build'
import { samples } from '../../test-support/samples/ticker-map'
import { MAX_RWA_IDS_PER_REQUEST } from './client'
import { createRwaReference } from './reference-prices'
import { rwaSamples } from '../../test-support/samples/coingecko'

const coins = samples.map(({ id, symbol, name, image }) => ({ id, symbol, name, image }))
const mints = new Map(samples.flatMap((coin) => (coin.solanaMint ? [[coin.id, coin.solanaMint] as const] : [])))
const map = buildTickerMap(coins, mints, new Date('2026-12-12T00:00:00Z'))
const tickerMap = { get: () => Promise.resolve(map) }
const proConfig = { ...testConfig, coingecko: { ...testConfig.coingecko, plan: 'pro' as const } }

const priceOf = (id: string) => rwaSamples.markets.find((row) => row.id === id)?.tokenized_market_data?.current_price
const NVDA_MINT = samples.find((coin) => coin.id === 'nvidia-xstock')?.solanaMint ?? ''
const BRK_MINT = samples.find((coin) => coin.id === 'berkshire-hathaway-xstock')?.solanaMint ?? ''

function fakeClient(list = rwaSamples.list) {
  const prices = new Map(rwaSamples.markets.map((row) => [row.id, row.tokenized_market_data?.current_price ?? 0]))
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
    ['an ETF with the same symbol', { id: 'fake-nvda-etf', symbol: 'nvda', asset_type: 'etf' }, undefined],
  ])('is not confused by %s', async (_name, other, expected) => {
    const client = fakeClient([...rwaSamples.list, other])
    const found = await createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT])
    expect(found.get(NVDA_MINT)).toBe(expected)
  })

  it('leaves out a stock whose market has no price, without failing the others', async () => {
    const client = {
      ...fakeClient(),
      rwaPrices: vi.fn(() => Promise.resolve(new Map([['berkshire-hathaway', 561.26]]))),
    }
    const found = await createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT, BRK_MINT])
    expect(found).toEqual(new Map([[BRK_MINT, 561.26]]))
  })

  it('asks for more than 250 stocks in batches of 250', async () => {
    const stocks = Array.from({ length: MAX_RWA_IDS_PER_REQUEST + 50 }, (_, i) => ({
      ticker: `S${i}`,
      mint: address(i + 1),
    }))
    const rows = stocks.map(({ ticker, mint }) => ({
      ticker,
      mint,
      symbol: `${ticker}x`,
      name: `${ticker} xStock`,
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
    }))
    const manyMap = {
      get: () => Promise.resolve({ ...map, byTicker: new Map(rows.map((row) => [row.ticker, [row]])) }),
    }
    const list = rows.map((row) => ({ id: `rwa-${row.ticker}`, symbol: row.ticker.toLowerCase(), asset_type: 'stock' }))
    const rwaPrices = vi.fn((ids: readonly string[]) => Promise.resolve(new Map(ids.map((id) => [id, 10] as const))))
    const client = { ...fakeClient(list), rwaPrices }
    const found = await createRwaReference(testConfig, client, manyMap).prices(stocks.map(({ mint }) => mint))
    expect(found.size).toBe(stocks.length)
    expect(rwaPrices.mock.calls.map(([ids]) => ids.length)).toEqual([MAX_RWA_IDS_PER_REQUEST, 50])
  })

  it('throws when the RWA list cannot be read, so the guard gives no verdict', async () => {
    const client = { ...fakeClient(), rwaList: vi.fn(() => Promise.reject(new Error('coingecko answered 500'))) }
    await expect(createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT])).rejects.toThrow('500')
  })

  it('throws when Coingecko fails, so the guard can tell a failed read from a stock with no price', async () => {
    const client = { ...fakeClient(), rwaPrices: vi.fn(() => Promise.reject(new Error('coingecko answered 429'))) }
    await expect(createRwaReference(testConfig, client, tickerMap).prices([NVDA_MINT])).rejects.toThrow('429')
  })
})

describe('the venues of a stock', () => {
  it('are read once for the cache time, and only for a stock that is on the map', async () => {
    const client = fakeClient()
    const { venues } = createRwaReference(proConfig, client, tickerMap)
    const nvda = await venues('NVDA')
    expect(nvda?.top[0]?.name).toBeTruthy()
    expect(await venues('NVDA')).toBe(nvda)
    expect(await venues('ZZZZ')).toBeNull()
    expect(client.rwaTickers).toHaveBeenCalledTimes(1)
  })

  it('are null, not an error, when the read fails, and the failure is kept for the cache time', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const client = { ...fakeClient(), rwaTickers: vi.fn(() => Promise.reject(new Error('coingecko answered 401'))) }
    const { venues } = createRwaReference(proConfig, client, tickerMap)
    expect(await venues('NVDA')).toBeNull()
    expect(await venues('NVDA')).toBeNull()
    expect(client.rwaTickers).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('are not asked for at all on the Demo plan, which cannot read them', async () => {
    const client = fakeClient()
    expect(await createRwaReference(testConfig, client, tickerMap).venues('NVDA')).toBeNull()
    expect(client.rwaTickers).not.toHaveBeenCalled()
  })
})
