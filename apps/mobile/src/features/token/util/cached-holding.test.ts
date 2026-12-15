import type { Holding, Portfolio } from '@angler-pocket/shared'
import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'

import { cachedHolding } from './cached-holding'

const SOL = 'So11111111111111111111111111111111111111112'
const SAMPLE_WALLET = '2ERvHyb47QDDNZgCnxznyPxP2jXhL1Ji2ydpZ3Eif2MJ'
const OWN_WALLET = '4gkSSwtQaStyHayq7oosFDPKT5FnXDzc2yuYdDAMuQqt'

const sol: Holding = {
  mint: SOL,
  symbol: 'SOL',
  name: 'Wrapped SOL',
  logoUrl: null,
  amount: 2.23,
  priceUsd: 56.15,
  valueUsd: 125.21,
  change24hPct: 1.2,
}

const portfolioOf = (wallet: string, holdings: Holding[]): Portfolio => ({
  wallet,
  totalValueUsd: holdings.reduce((total, holding) => total + (holding.valueUsd ?? 0), 0),
  change24hUsd: 0,
  change24hPct: null,
  holdings,
  updatedAt: '2026-12-15T12:00:00.000Z',
})

function cacheWith(portfolios: Record<string, Portfolio>): QueryClient {
  const queryClient = new QueryClient()
  for (const [wallet, portfolio] of Object.entries(portfolios)) {
    queryClient.setQueryData(['portfolio', wallet], portfolio)
  }
  return queryClient
}

describe('cachedHolding', () => {
  it('reads the holding of the active wallet', () => {
    const queryClient = cacheWith({ [OWN_WALLET]: portfolioOf(OWN_WALLET, [sol]) })

    expect(cachedHolding(queryClient, OWN_WALLET, SOL)).toEqual(sol)
  })

  it('does not read the cached portfolio of another wallet: an empty wallet holds none after the sample was on screen', () => {
    const queryClient = cacheWith({
      [SAMPLE_WALLET]: portfolioOf(SAMPLE_WALLET, [sol]),
      [OWN_WALLET]: portfolioOf(OWN_WALLET, []),
    })

    expect(cachedHolding(queryClient, OWN_WALLET, SOL)).toBeUndefined()
  })

  it('reads the sample portfolio while the sample is the active wallet', () => {
    const queryClient = cacheWith({
      [SAMPLE_WALLET]: portfolioOf(SAMPLE_WALLET, [sol]),
      [OWN_WALLET]: portfolioOf(OWN_WALLET, []),
    })

    expect(cachedHolding(queryClient, SAMPLE_WALLET, SOL)).toEqual(sol)
  })

  it('has no holding without a wallet, even when a portfolio is cached', () => {
    const queryClient = cacheWith({ [SAMPLE_WALLET]: portfolioOf(SAMPLE_WALLET, [sol]) })

    expect(cachedHolding(queryClient, null, SOL)).toBeUndefined()
  })

  it('has no holding when the active wallet has no cached portfolio yet', () => {
    const queryClient = cacheWith({ [SAMPLE_WALLET]: portfolioOf(SAMPLE_WALLET, [sol]) })

    expect(cachedHolding(queryClient, OWN_WALLET, SOL)).toBeUndefined()
  })
})
