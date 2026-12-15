import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../../core/token-types'
import { WSOL_MINT } from '../../solana/constants'
import { testConfig } from '../../../test-support/helpers'
import { choosePricedPool, createNativeCoin } from './native-coin'
import { wsolPoolsSample } from '../../../test-support/samples/coingecko'

const ORCA_SOL_USDC = 'Czfq3xZZDmsdGdUyrNLtRhGc47cXcZtLG4crryfu44zE'
const { maxPoolGapPct } = testConfig.nativeCoin
const pools = wsolPoolsSample.pools.data

const onchain: TokenSnapshot = {
  mint: WSOL_MINT,
  symbol: 'SOL',
  name: 'Wrapped SOL',
  logoUrl: null,
  priceUsd: 57.62,
  rawPriceUsd: 57.62,
  multiplier: 1,
  multiplierSource: 'none',
  change24hPct: -0.4,
  reserveUsd: 1.5e10,
  topPoolAddress: '7Bqxw8DRkHJc1iGcxbXJFqH9NPtJABetRSFQJsPEYaJp',
  topPoolReserveUsd: 1.7e9,
  volume24hUsd: null,
}

describe('choosePricedPool', () => {
  it('picks the deepest pool that agrees with the coin price, not a pool of a worthless token', () => {
    const chosen = choosePricedPool(pools, WSOL_MINT, wsolPoolsSample.coinPriceUsd, maxPoolGapPct)
    expect(chosen?.address).toBe(ORCA_SOL_USDC)
    expect(chosen?.reserveUsd).toBeGreaterThan(1e7)
    expect(chosen?.reserveUsd).toBeLessThan(1e8)
  })

  it('finds no pool when none is near the price', () => {
    expect(choosePricedPool(pools, WSOL_MINT, 1000, maxPoolGapPct)).toBeNull()
  })
})

describe('createNativeCoin', () => {
  const client = {
    nativeCoinId: vi.fn(() => Promise.resolve('solana')),
    coinPrice: vi.fn(() => Promise.resolve({ priceUsd: wsolPoolsSample.coinPriceUsd, change24hPct: 0.51 })),
    tokenPools: vi.fn(() => Promise.resolve(pools)),
  }

  it('prices SOL over all its markets and takes its candles from the agreeing pool', async () => {
    const snapshot = await createNativeCoin(testConfig, client).snapshot(onchain)
    expect(snapshot.priceUsd).toBe(58.3)
    expect(snapshot.change24hPct).toBe(0.51)
    expect(snapshot.topPoolAddress).toBe(ORCA_SOL_USDC)
    expect(client.coinPrice).toHaveBeenCalledWith('solana')
  })

  it('keeps the onchain snapshot when the coin price cannot be read', async () => {
    const down = { ...client, coinPrice: vi.fn(() => Promise.reject(new Error('down'))) }
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(await createNativeCoin(testConfig, down).snapshot(onchain)).toEqual(onchain)
  })
})
