import type { Holding, Portfolio } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { WSOL_MINT } from '../solana/constants'
import { address, testConfig } from '../testing'
import { createHeldTokens } from './held-tokens'

const holding = (mint: string, symbol: string): Holding => ({
  mint,
  symbol,
  name: symbol,
  logoUrl: null,
  amount: 1,
  priceUsd: 1,
  valueUsd: 1,
  change24hPct: 0,
})

const portfolio = (holdings: Holding[]): Portfolio => ({
  wallet: address(1),
  totalValueUsd: 0,
  change24hUsd: 0,
  change24hPct: null,
  holdings,
  updatedAt: '2026-12-08T10:00:00.000Z',
})

describe('createHeldTokens', () => {
  it('reads the holdings of the wallet in live mode and skips a holding without a symbol', async () => {
    const held = createHeldTokens(
      { ...testConfig, demo: false },
      { get: () => Promise.resolve(portfolio([holding(address(2), 'JUP'), holding(address(3), '')])) },
    )
    expect(await held(address(1))).toEqual([{ mint: address(2), symbol: 'JUP' }])
  })

  it('gives a demo wallet the recorded tokens without touching the portfolio', async () => {
    const held = createHeldTokens(testConfig, { get: () => Promise.reject(new Error('no portfolio in demo')) })
    expect(await held(address(1))).toContainEqual({ mint: WSOL_MINT, symbol: 'SOL' })
  })
})
