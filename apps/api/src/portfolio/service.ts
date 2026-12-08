import type { Portfolio } from '@angler-pocket/shared'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import type { Market } from '../coingecko/market'
import type { BalanceReader } from '../solana/balances'
import { buildPortfolio } from './math'

const MS_PER_SECOND = 1000

export function createPortfolioService(config: Config, balances: BalanceReader, market: Market, now = Date.now) {
  const cache = new TtlCache<Portfolio>(config.cacheTtlSeconds * MS_PER_SECOND, now)

  return {
    async get(wallet: string): Promise<Portfolio> {
      const cached = cache.get(wallet)
      if (cached !== undefined) return cached
      const raw = await balances.read(wallet)
      const snapshots = await market.snapshots(raw.map((balance) => balance.mint))
      const portfolio = buildPortfolio({
        wallet,
        balances: raw,
        snapshots,
        rules: config.portfolio,
        now: new Date(now()),
      })
      cache.set(wallet, portfolio)
      return portfolio
    },
  }
}
