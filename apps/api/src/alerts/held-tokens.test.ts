import type { Holding, Portfolio } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { address } from '../../test-support/helpers'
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
  it('reads the holdings of the wallet in order and skips a holding without a symbol', async () => {
    const held = createHeldTokens({
      get: () =>
        Promise.resolve(portfolio([holding(address(2), 'JUP'), holding(address(3), ''), holding(address(4), 'SOL')])),
    })
    expect(await held(address(1))).toEqual([
      { mint: address(2), symbol: 'JUP' },
      { mint: address(4), symbol: 'SOL' },
    ])
  })
})
