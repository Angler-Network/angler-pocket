import { describe, expect, it, vi } from 'vitest'

import { createCoingeckoMarket } from '../coingecko'
import { WSOL_MINT } from '../solana/constants'
import { address, jsonResponse, requestUrl, testConfig, withChainReads } from '../../test-support/helpers'
import type { Fetch } from '../core/upstream'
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

function marketFor(fetchImpl: Fetch, priceMayShow = () => Promise.resolve(true)) {
  return createCoingeckoNewsMarket(
    createCoingeckoMarket(testConfig, withChainReads(fetchImpl)),
    { has: (mint) => Promise.resolve(mint === USDC_MINT) },
    priceMayShow,
    (mint) => Promise.resolve(mint === STOCK_MINT ? { ticker: 'AMZN', name: 'Amazon.com' } : null),
  )
}

const STOCK_MINT = address(7)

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

  it('gives the company of a tokenized stock, and none for a coin', async () => {
    const stock = marketFor(coingeckoStub([{ mint: STOCK_MINT, symbol: 'amznx' }]))
    expect(await stock.tokens.byMint(STOCK_MINT)).toEqual({
      mint: STOCK_MINT,
      symbol: 'AMZNX',
      stablecoin: false,
      company: { ticker: 'AMZN', name: 'Amazon.com' },
    })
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

describe('createCoingeckoNewsMarket token lookups in one turn', () => {
  const lookups = (fetchImpl: Fetch, mints: string[]) => {
    const market = marketFor(fetchImpl)
    return Promise.allSettled(mints.map((mint) => market.tokens.byMint(mint)))
  }

  it('read all the tokens of a wallet in one request for the prices and one for the infos', async () => {
    const paths: string[] = []
    const stub = coingeckoStub([
      { mint: JUP_MINT, symbol: 'JUP' },
      { mint: USDC_MINT, symbol: 'USDC' },
      { mint: WSOL_MINT, symbol: 'SOL' },
    ])
    const counting: Fetch = (input, init) => {
      paths.push(requestUrl(input).pathname)
      return stub(input, init)
    }
    const results = await lookups(counting, [JUP_MINT, USDC_MINT, WSOL_MINT])
    expect(results.map((result) => (result.status === 'fulfilled' ? result.value?.symbol : result.status))).toEqual([
      'JUP',
      'USDC',
      'SOL',
    ])
    expect(paths.filter((path) => path.includes('token_price'))).toHaveLength(1)
    expect(paths.filter((path) => path.includes('tokens/multi'))).toHaveLength(1)
  })

  it('answer each mint by itself: a known one is a token, an unknown one is null, a failed read fails them all', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const mixed = await lookups(coingeckoStub([{ mint: JUP_MINT, symbol: 'JUP' }]), [JUP_MINT, address(9)])
    expect(mixed.map((result) => (result.status === 'fulfilled' ? (result.value?.symbol ?? null) : 'failed'))).toEqual([
      'JUP',
      null,
    ])

    const failed = await lookups(() => Promise.resolve(jsonResponse({}, 503)), [JUP_MINT, USDC_MINT])
    expect(failed.map((result) => result.status)).toEqual(['rejected', 'rejected'])
    vi.restoreAllMocks()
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

  it('has no series, and reads no candles, for a stock whose price may not show', async () => {
    let calls = 0
    const market = marketFor(
      coingeckoStub([{ mint: JUP_MINT, symbol: 'JUP' }], () => (calls += 1)),
      () => Promise.resolve(false),
    )
    expect(await market.prices.series({ mint: JUP_MINT, symbol: 'JUP', stablecoin: false })).toBeNull()
    expect(calls).toBe(0)
  })

  it('has no series for a token without a pool', async () => {
    const market = marketFor(coingeckoStub([]))
    expect(await market.prices.series({ mint: address(9), symbol: 'X', stablecoin: false })).toBeNull()
  })
})
