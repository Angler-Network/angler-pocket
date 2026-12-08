import type { Portfolio } from '@angler-pocket/shared'

import type { HeldToken } from './match'

type PortfolioReader = { get(wallet: string): Promise<Portfolio> }

/**
 * The tokens of the wallet's portfolio, most valuable first. Demo mode serves the recorded sample portfolio for every
 * wallet, so the alerts need no separate demo data.
 */
export function createHeldTokens(portfolios: PortfolioReader): (wallet: string) => Promise<HeldToken[]> {
  return async (wallet) => {
    const { holdings } = await portfolios.get(wallet)
    return holdings.filter((holding) => holding.symbol !== '').map(({ mint, symbol }) => ({ mint, symbol }))
  }
}
