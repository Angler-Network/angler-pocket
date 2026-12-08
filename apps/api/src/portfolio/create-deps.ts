import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createDemoBalanceReader } from '../demo/balances'
import { loadDataset } from '../demo/load'
import { createDemoPortfolioMarket, type PortfolioMarket } from '../demo/portfolio-market'
import { fixturesDir } from '../demo/schema'
import { createBalanceReader, type BalanceReader } from '../solana/balances'
import type { Fetch } from '../upstream'

export type PortfolioDeps = { balances: BalanceReader; market: PortfolioMarket }

/** Demo mode serves the recorded sample wallet, prices and candles; live mode reads the chain and Coingecko. */
export function createPortfolioDeps(config: Config, coingecko: CoingeckoData, fetchImpl: Fetch): PortfolioDeps {
  if (!config.demo) {
    const balances = createBalanceReader({ url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs }, fetchImpl)
    return { balances, market: coingecko.market }
  }
  const data = loadDataset(fixturesDir)
  return { balances: createDemoBalanceReader(data), market: createDemoPortfolioMarket(data, () => new Date()) }
}
