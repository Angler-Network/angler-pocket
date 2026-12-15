import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../../core/token-types'
import type { TickerMapRow } from '../../ticker-map/build'
import { address } from '../../../test-support/helpers'
import { createStockVersions } from './stock-versions'

const row = (symbol: string, issuer: string, mint: string): TickerMapRow => ({
  ticker: 'NVDA',
  mint,
  symbol,
  name: `NVIDIA ${symbol}`,
  issuer,
  logoUrl: null,
})
const snapshot = (mint: string, priceUsd: number, liquidity: number, volume: number | null): TokenSnapshot => ({
  mint,
  symbol: null,
  name: null,
  logoUrl: null,
  priceUsd,
  rawPriceUsd: priceUsd,
  multiplier: 1,
  multiplierSource: 'none',
  change24hPct: null,
  reserveUsd: liquidity,
  topPoolAddress: null,
  topPoolReserveUsd: liquidity,
  volume24hUsd: volume,
})

const [XSTOCK, ONDO, THIN] = [address(1), address(2), address(3)]
const GUARD = { liquidityFloorUsd: 10_000, maxReferenceGapPct: 5, noteReferenceGapPct: 1 }
const rows = [
  row('nvdax', 'xstocks-ecosystem', XSTOCK),
  row('nvdaon', 'ondo-tokenized-assets', ONDO),
  row('nvdar', 'remora', THIN),
]
const snapshots = new Map<string, TokenSnapshot | null>([
  [XSTOCK, snapshot(XSTOCK, 131, 2_000_000, 500_000)],
  [ONDO, snapshot(ONDO, 128, 9_000_000, null)],
  [THIN, snapshot(THIN, 135, 4_000, 120)],
])
const deps = (overrides: Partial<Parameters<typeof createStockVersions>[0]> = {}) => ({
  tokens: (ticker: string) => Promise.resolve(ticker === 'NVDA' ? rows : []),
  snapshots: () => Promise.resolve(snapshots),
  referencePrices: () => Promise.resolve(new Map([[XSTOCK, 130]])),
  ...overrides,
})

describe('createStockVersions', () => {
  it('lists every token of the ticker, the deepest pool first, with its gap to the reference price and its volume', async () => {
    const answer = await createStockVersions(deps(), GUARD)('NVDA')
    expect(answer?.referencePriceUsd).toBe(130)
    expect(answer?.versions.map((version) => version.token.symbol)).toEqual(['nvdaon', 'nvdax', 'nvdar'])
    const [ondo, xstock, thin] = answer?.versions ?? []
    expect(ondo?.gapPct).toBeCloseTo(((128 - 130) / 130) * 100)
    expect(xstock).toMatchObject({ volume24hUsd: 500_000, chain: 'solana' })
    expect(xstock?.gapPct).toBeCloseTo(((131 - 130) / 130) * 100)
    expect(ondo?.volume24hUsd).toBeNull()
    expect(thin?.token.liquidityUsd).toBe(4_000)
    expect(answer?.versions.map((version) => version.issuerName)).toEqual(['Ondo', 'xStocks', 'remora'])
  })

  // The NVDA versions of 12 December 2026: a $991 pool priced 42.5% above the other venues was listed as if it traded there.
  it('gives each version the verdict of the stock guard: a thin pool or a price far from the other venues', async () => {
    const far = new Map(snapshots).set(XSTOCK, snapshot(XSTOCK, 185, 2_000_000, 0))
    const answer = await createStockVersions(deps({ snapshots: () => Promise.resolve(far) }), GUARD)('NVDA')
    const verdicts = Object.fromEntries(
      answer?.versions.map((version) => [version.token.symbol, version.unreliable]) ?? [],
    )
    expect(verdicts).toEqual({ nvdaon: null, nvdax: 'price_gap', nvdar: 'thin_pool' })
  })

  it('has no gap for any version when the reference price cannot be read, and still lists them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const answer = await createStockVersions(
      deps({ referencePrices: () => Promise.reject(new Error('down')) }),
      GUARD,
    )('NVDA')
    warn.mockRestore()
    expect(answer?.referencePriceUsd).toBeNull()
    expect(answer?.versions).toHaveLength(3)
    expect(answer?.versions.every((version) => version.gapPct === null)).toBe(true)
  })

  it('has no gap for a token with no price, and has nothing for a ticker with no token', async () => {
    const unpriced = new Map<string, TokenSnapshot | null>([[XSTOCK, null]])
    const answer = await createStockVersions(deps({ snapshots: () => Promise.resolve(unpriced) }), GUARD)('NVDA')
    expect(answer?.versions.every((version) => version.gapPct === null && version.token.priceUsd === null)).toBe(true)
    expect(await createStockVersions(deps(), GUARD)('ZZZZ')).toBeNull()
  })
})
