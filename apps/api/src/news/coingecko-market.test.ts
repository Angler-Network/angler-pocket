import { describe, expect, it, vi } from 'vitest'

import { createCoingeckoData } from '../coingecko'
import { WSOL_MINT } from '../solana/constants'
import { address, jsonResponse, requestUrl, testConfig } from '../testing'
import type { Fetch } from '../upstream'
import { createCoingeckoNewsMarket } from './coingecko-market'

const HOUR = 3600
const T0 = 1_765_000_000 - (1_765_000_000 % HOUR)
const JUP_MINT = address(1)
const USDC_MINT = address(2)
const POOL = address(3)

type Known = { mint: string; symbol: string | null }

function coingeckoStub(known: readonly Known[], onOhlcv?: () => void): Fetch {
  return (input) => {
    const { pathname } = requestUrl(input)
    if (pathname.includes('token_price')) {
      const prices = Object.fromEntries(known.map((token) => [token.mint, '2']))
      return Promise.resolve(jsonResponse({ data: { attributes: { token_prices: prices } } }))
    }
    if (pathname.includes('tokens/multi')) {
      const data = known.map((token) => ({
        attributes: { address: token.mint, symbol: token.symbol, name: 'n' },
        relationships: { top_pools: { data: [{ id: `solana_${POOL}` }] } },
      }))
      return Promise.resolve(jsonResponse({ data }))
    }
    onOhlcv?.()
    const candles = [
      [T0, 10, 11, 9, 10.5, 1],
      [T0 + HOUR, 11, 13, 10, 12, 1],
    ]
    return Promise.resolve(jsonResponse({ data: { attributes: { ohlcv_list: candles } } }))
  }
}

function marketFor(fetchImpl: Fetch) {
  return createCoingeckoNewsMarket(createCoingeckoData(testConfig, fetchImpl), {
    has: (mint) => Promise.resolve(mint === USDC_MINT),
  })
}

describe('createCoingeckoNewsMarket tokens', () => {
  const market = marketFor(
    coingeckoStub([
      { mint: JUP_MINT, symbol: 'jup' },
      { mint: USDC_MINT, symbol: 'usdc' },
      { mint: WSOL_MINT, symbol: 'wSOL' },
      { mint: address(4), symbol: null },
    ]),
  )

  it('resolves a mint to its upper-case symbol and flags the stablecoin mints', async () => {
    expect(await market.tokens.byMint(JUP_MINT)).toEqual({ mint: JUP_MINT, symbol: 'JUP', stablecoin: false })
    expect(await market.tokens.byMint(USDC_MINT)).toMatchObject({ symbol: 'USDC', stablecoin: true })
  })

  it('maps the wrapped SOL mint to the SOL ticker', async () => {
    expect(await market.tokens.byMint(WSOL_MINT)).toMatchObject({ symbol: 'SOL' })
  })

  it('returns a known token without a symbol, and null for a mint that Coingecko does not know', async () => {
    expect(await market.tokens.byMint(address(4))).toEqual({ mint: address(4), symbol: null, stablecoin: false })
    expect(await marketFor(coingeckoStub([])).tokens.byMint(address(9))).toBeNull()
  })

  it('throws when Coingecko fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const failing = marketFor(() => Promise.resolve(jsonResponse({}, 401)))
    await expect(failing.tokens.byMint(JUP_MINT)).rejects.toThrow('token lookup failed')
    warn.mockRestore()
  })
})

describe('createCoingeckoNewsMarket prices', () => {
  it('reads every price of a token from one hourly series', async () => {
    let calls = 0
    const market = marketFor(coingeckoStub([{ mint: JUP_MINT, symbol: 'JUP' }], () => (calls += 1)))
    const series = await market.prices.series({ mint: JUP_MINT, symbol: 'JUP', stablecoin: false })

    expect(series?.priceNow).toBe(12)
    expect(series?.priceAt(new Date((T0 + 10) * 1000))).toBe(10)
    expect(series?.priceAt(new Date((T0 + HOUR + 10) * 1000))).toBe(11)
    expect(series?.priceAt(new Date((T0 - HOUR) * 1000))).toBeNull()
    expect(calls).toBe(1)
  })

  it('has no series for a token without a pool', async () => {
    const market = marketFor(coingeckoStub([]))
    expect(await market.prices.series({ mint: address(9), symbol: 'X', stablecoin: false })).toBeNull()
  })
})
