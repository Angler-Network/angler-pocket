import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, requestUrl, testConfig } from '../../test-support/helpers'
import { createCoingeckoClient, MAX_RWA_IDS_PER_REQUEST } from './client'
import { rwaSamples } from '../../test-support/samples/coingecko'

const client = (fetchImpl: Parameters<typeof createCoingeckoClient>[1]) => createCoingeckoClient(testConfig, fetchImpl)
const ticker = rwaSamples.tickers.tickers[0]

describe('the RWA prices', () => {
  // One malformed row of a batch must cost that stock only: the swap fails closed for every stock when the read throws.
  it('leave out a row with no tokenized data, a null price or a broken shape, and keep the others', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const rows = [
      { id: 'nvidia', tokenized_market_data: { current_price: 127.9 } },
      { id: 'no-block' },
      { id: 'null-block', tokenized_market_data: null },
      { id: 'null-price', tokenized_market_data: { current_price: null } },
      { id: 'zero-price', tokenized_market_data: { current_price: 0 } },
      { id: 'broken', tokenized_market_data: { current_price: 'a lot' } },
      { tokenized_market_data: { current_price: 5 } },
    ]
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(rows)))
    const prices = await client(fetchImpl).rwaPrices(rows.map((row) => row.id ?? 'x'))
    expect(prices).toEqual(new Map([['nvidia', 127.9]]))
    warn.mockRestore()
  })

  it('refuse more ids than one request takes', async () => {
    const ids = Array.from({ length: MAX_RWA_IDS_PER_REQUEST + 1 }, (_, i) => `id-${i}`)
    await expect(client(vi.fn()).rwaPrices(ids)).rejects.toThrow('too many ids')
  })
})

describe('the RWA tickers', () => {
  const page = (size: number) => ({ tickers: Array.from({ length: size }, () => ticker) })

  it('are read page by page until a short page, so the venue totals cover them all', async () => {
    const pages = [100, 100, 78]
    const fetchImpl = vi.fn((input: Parameters<typeof fetch>[0]) => {
      const number = Number(requestUrl(input).searchParams.get('page'))
      return Promise.resolve(jsonResponse(page(pages[number - 1] ?? 0)))
    })
    expect(await client(fetchImpl).rwaTickers('nvidia')).toHaveLength(278)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('stop at the page cap when Coingecko never sends a short page', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(page(100))))
    await client(fetchImpl).rwaTickers('nvidia')
    expect(fetchImpl.mock.calls.length).toBeLessThan(20)
    warn.mockRestore()
  })
})
