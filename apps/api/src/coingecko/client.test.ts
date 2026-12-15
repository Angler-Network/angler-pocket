import { describe, expect, it, vi } from 'vitest'

import { address, fixedMultipliers, jsonResponse, requestUrl, testConfig } from '../../test-support/helpers'
import { UpstreamError } from '../core/upstream'
import { createCoingeckoClient, MAX_ADDRESSES_PER_REQUEST } from './client'
import { createMarket } from './market/market'

const mints = Array.from({ length: MAX_ADDRESSES_PER_REQUEST * 2 + 5 }, (_, i) => address(i + 1))

function pricesBody(requested: string[]) {
  const byAddress = (value: string) => Object.fromEntries(requested.map((mint) => [mint, value]))
  return {
    data: {
      attributes: {
        token_prices: byAddress('2.5'),
        h24_price_change_percentage: byAddress('-4.2'),
        total_reserve_in_usd: byAddress('90000.5'),
      },
    },
  }
}

function infosBody(requested: string[]) {
  return {
    data: requested.map((mint) => ({
      id: `solana_${mint}`,
      attributes: {
        address: mint,
        name: `Name ${mint.slice(0, 3)}`,
        symbol: 'SYM',
        image_url: 'https://img.test/x.png',
      },
      relationships: { top_pools: { data: [{ id: `solana_pool${mint.slice(0, 5)}` }] } },
    })),
    included: requested.map((mint) => ({
      id: `solana_pool${mint.slice(0, 5)}`,
      attributes: { reserve_in_usd: '40000.25' },
    })),
  }
}

function fakeCoingecko() {
  return vi.fn((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    if (new Headers(init?.headers).get('x-cg-demo-api-key') !== 'test-key')
      return Promise.resolve(jsonResponse({}, 401))
    const url = requestUrl(input)
    const requested = (url.pathname.split('/').at(-1) ?? '').split(',')
    return Promise.resolve(
      jsonResponse(url.pathname.includes('token_price') ? pricesBody(requested) : infosBody(requested)),
    )
  })
}

describe('market snapshots', () => {
  it('batches addresses, sends the key (the fake rejects requests without it), parses decimal strings, and serves repeats from the cache', async () => {
    const fetchImpl = fakeCoingecko()
    const market = createMarket(testConfig, createCoingeckoClient(testConfig, fetchImpl), fixedMultipliers())

    const snapshots = await market.snapshots(mints)
    expect(fetchImpl).toHaveBeenCalledTimes(6)
    expect(snapshots.get(mints[0] ?? '')).toMatchObject({
      priceUsd: 2.5,
      change24hPct: -4.2,
      reserveUsd: 90000.5,
      topPoolAddress: `pool${(mints[0] ?? '').slice(0, 5)}`,
      topPoolReserveUsd: 40000.25,
    })

    await market.snapshots(mints)
    expect(fetchImpl).toHaveBeenCalledTimes(6)
  })

  it('marks unknown mints as null and leaves mints of a failed batch absent', async () => {
    const [known, unknown, failing] = [address(1), address(2), address(3)] as [string, string, string]
    const fetchImpl = vi.fn((input: Parameters<typeof fetch>[0]) => {
      const path = requestUrl(input).pathname
      if (path.includes(failing)) return Promise.resolve(jsonResponse({}, 429))
      const body = path.includes('token_price') ? pricesBody([known]) : infosBody([known])
      return Promise.resolve(jsonResponse(body))
    })
    const market = createMarket(testConfig, createCoingeckoClient(testConfig, fetchImpl), fixedMultipliers())
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    const first = await market.snapshots([known, unknown])
    expect(first.get(unknown)).toBeNull()
    expect(first.get(known)?.priceUsd).toBe(2.5)

    const second = await market.snapshots([failing])
    expect(second.has(failing)).toBe(false)
    warn.mockRestore()
  })
})

describe('coingecko client', () => {
  it('rejects a response that breaks the schema and reports the status of an error', async () => {
    const bad = createCoingeckoClient(testConfig, () =>
      Promise.resolve(jsonResponse({ data: { attributes: { token_prices: { a: 'abc' } } } })),
    )
    await expect(bad.tokenPrices(['a'])).rejects.toThrow(/failed validation/)

    const denied = createCoingeckoClient(testConfig, () => Promise.resolve(jsonResponse({}, 401)))
    await expect(denied.tokenInfos(['a'])).rejects.toMatchObject({ status: 401 })
    await expect(denied.tokenInfos(['a'])).rejects.toBeInstanceOf(UpstreamError)
  })

  it('returns candles oldest first with the token and currency in the query', async () => {
    let requested = new URL('https://unset.test')
    const fetchImpl = (input: Parameters<typeof fetch>[0]) => {
      requested = requestUrl(input)
      return Promise.resolve(
        jsonResponse({
          data: {
            attributes: {
              ohlcv_list: [
                [200, 2, 3, 1, 2.5, 10],
                [100, 1, 2, 0.5, 1.5, 5],
              ],
            },
          },
        }),
      )
    }
    const client = createCoingeckoClient(testConfig, fetchImpl)
    const candles = await client.poolOhlcv({ pool: 'p', mint: address(1), unit: 'hour', aggregate: 1, limit: 2 })
    expect(candles.map((c) => c.time)).toEqual([100, 200])
    expect(requested.searchParams.get('token')).toBe(address(1))
    expect(requested.searchParams.get('currency')).toBe('usd')
    expect(requested.searchParams.get('include_empty_intervals')).toBe('true')
  })
})

describe('ticker map data', () => {
  const marketsPage = (size: number, offset: number) =>
    Array.from({ length: size }, (_, i) => ({ id: `c${offset + i}`, symbol: 's', name: 'n', image: 'missing' }))

  it('reads a category page by page until a short page', async () => {
    const fetchImpl = vi.fn((input: Parameters<typeof fetch>[0]) => {
      const page = Number(requestUrl(input).searchParams.get('page'))
      return Promise.resolve(jsonResponse(marketsPage(page === 1 ? 250 : 3, page * 1000)))
    })
    const coins = await createCoingeckoClient(testConfig, fetchImpl).categoryCoins('tokenized-stock')
    expect(coins).toHaveLength(253)
    expect(coins[0]?.image).toBeNull()
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    expect(requestUrl(fetchImpl.mock.calls[0]?.[0] ?? '').searchParams.get('category')).toBe('tokenized-stock')
  })

  it('keeps the Solana mint of each coin and skips the coins without one', async () => {
    const mint = address(7)
    const fetchImpl = vi.fn(() =>
      Promise.resolve(
        jsonResponse([
          { id: 'with-mint', platforms: { solana: mint, ethereum: '0xabc' } },
          { id: 'ethereum-only', platforms: { ethereum: '0xabc' } },
          { id: 'blank', platforms: { solana: '' } },
          { id: 'none', platforms: {} },
        ]),
      ),
    )
    const mints = await createCoingeckoClient(testConfig, fetchImpl).solanaMints()
    expect([...mints]).toEqual([['with-mint', mint]])
  })
})
