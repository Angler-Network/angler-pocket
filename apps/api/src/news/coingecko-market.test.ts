import { describe, expect, it, vi } from 'vitest'

import { createCoingeckoData } from '../coingecko'
import { address, jsonResponse, requestUrl, testConfig } from '../testing'
import type { Fetch } from '../upstream'
import { createCoingeckoNewsMarket } from './coingecko-market'

const SOL_MINT = address(1)
const USDC_MINT = address(2)
const POOL = address(3)
const PUBLISHED_AT = 1_765_000_000

function coingeckoStub(known: readonly { mint: string; symbol: string; price: number }[]): Fetch {
  return (input) => {
    const { pathname } = requestUrl(input)
    if (pathname.includes('token_price')) {
      const prices = Object.fromEntries(known.map((token) => [token.mint, String(token.price)]))
      return Promise.resolve(jsonResponse({ data: { attributes: { token_prices: prices } } }))
    }
    if (pathname.includes('tokens/multi')) {
      const data = known.map((token) => ({
        attributes: { address: token.mint, symbol: token.symbol, name: token.symbol },
        relationships: { top_pools: { data: [{ id: `solana_${POOL}` }] } },
      }))
      return Promise.resolve(jsonResponse({ data }))
    }
    const candles = [[PUBLISHED_AT - 60, 90, 91, 89, 90.5, 10]]
    return Promise.resolve(jsonResponse({ data: { attributes: { ohlcv_list: candles } } }))
  }
}

function marketFor(fetchImpl: Fetch) {
  return createCoingeckoNewsMarket(createCoingeckoData(testConfig, fetchImpl), new Set([USDC_MINT]))
}

describe('createCoingeckoNewsMarket', () => {
  const market = marketFor(
    coingeckoStub([
      { mint: SOL_MINT, symbol: 'sol', price: 120 },
      { mint: USDC_MINT, symbol: 'usdc', price: 1 },
    ]),
  )

  it('resolves a mint to its upper-case symbol and flags the recorded stablecoin mints', async () => {
    expect(await market.tokens.byMint(SOL_MINT)).toEqual({ symbol: 'SOL', mint: SOL_MINT, stablecoin: false })
    expect(await market.tokens.byMint(USDC_MINT)).toMatchObject({ symbol: 'USDC', stablecoin: true })
  })

  it('prices a token now and at a publication time by its mint', async () => {
    const sol = { symbol: 'SOL', mint: SOL_MINT, stablecoin: false }
    expect(await market.prices.priceNow(sol)).toBe(120)
    expect(await market.prices.priceAt(sol, new Date(PUBLISHED_AT * 1000))).toBe(90)
  })

  it('has no price for a token without a mint and cannot resolve a bare symbol', async () => {
    const native = { symbol: 'SOL', mint: null, stablecoin: false }
    expect(await market.prices.priceNow(native)).toBeNull()
    expect(await market.prices.priceAt(native, new Date())).toBeNull()
    expect(await market.tokens.bySymbol('SOL')).toBeNull()
  })

  it('returns null for a mint that Coingecko does not know and throws when Coingecko fails', async () => {
    expect(await marketFor(coingeckoStub([])).tokens.byMint(address(9))).toBeNull()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const failing = marketFor(() => Promise.resolve(jsonResponse({}, 401)))
    await expect(failing.tokens.byMint(SOL_MINT)).rejects.toThrow('token lookup failed')
    warn.mockRestore()
  })
})
