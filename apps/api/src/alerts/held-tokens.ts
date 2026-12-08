import type { Portfolio } from '@angler-pocket/shared'

import type { Config } from '../config'
import { recordedTokens } from '../news/demo'
import type { HeldToken } from './match'

type PortfolioReader = { get(wallet: string): Promise<Portfolio> }

/** Live mode reads the wallet's holdings; demo mode has no demo portfolio yet, so the wallet holds the recorded tokens. */
export function createHeldTokens(
  config: Config,
  portfolios: PortfolioReader,
): (wallet: string) => Promise<HeldToken[]> {
  if (config.demo) {
    const recorded = recordedTokens()
    return () => Promise.resolve(recorded)
  }
  return async (wallet) => {
    const { holdings } = await portfolios.get(wallet)
    return holdings.filter((holding) => holding.symbol !== '').map(({ mint, symbol }) => ({ mint, symbol }))
  }
}
