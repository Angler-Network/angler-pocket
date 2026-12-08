import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createDemoBalanceReader } from '../demo/balances'
import { loadDataset } from '../demo/load'
import { createDemoPortfolioMarket, type PortfolioMarket } from '../demo/portfolio-market'
import { fixturesDir } from '../demo/schema'
import { createBalanceReader, type BalanceReader } from '../solana/balances'
import type { Fetch } from '../upstream'

export type PortfolioDeps = { balances: BalanceReader; market: PortfolioMarket }

/** Demo mode reads the recorded sample wallet, prices and candles; live mode reads the chain and Coingecko. */
export function createPortfolioDeps(config: Config, coingecko: CoingeckoData, fetchImpl: Fetch): PortfolioDeps {
  const chain = createBalanceReader({ url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs }, fetchImpl)
  if (!config.demo) return { balances: chain, market: coingecko.market }
  const data = loadDataset(fixturesDir)
  return { balances: createDemoBalanceReader(data, chain), market: createDemoPortfolioMarket(data, () => new Date()) }
}
