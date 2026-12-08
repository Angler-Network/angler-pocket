import type { Portfolio } from '@angler-pocket/shared'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import type { Market } from '../coingecko/market'
import type { BalanceReader } from '../solana/balances'
import { UpstreamError } from '../upstream'
import { buildPortfolio } from './math'
import type { RawBalance } from './types'

const MS_PER_SECOND = 1000

// Zero balances are not worth a price lookup; the cap bounds the Coingecko calls one wallet can cost.
function selectHeld(balances: readonly RawBalance[], maxTokens: number): RawBalance[] {
  const held = balances.filter((balance) => Number.isFinite(balance.amount) && balance.amount > 0)
  const mints = new Set([...new Set(held.map((balance) => balance.mint))].slice(0, maxTokens))
  return held.filter((balance) => mints.has(balance.mint))
}

export function createPortfolioService(config: Config, balances: BalanceReader, market: Market, now = Date.now) {
  const cache = new TtlCache<Portfolio>(config.cacheTtlSeconds * MS_PER_SECOND, now)
  const pricingExpected = config.coingecko.apiKey !== undefined

  return {
    async get(wallet: string): Promise<Portfolio> {
      const cached = cache.get(wallet)
      if (cached !== undefined) return cached
      const held = selectHeld(await balances.read(wallet), config.portfolio.maxTokens)
      const mints = [...new Set(held.map((balance) => balance.mint))]
      const snapshots = await market.snapshots(mints)
      const pricedCount = mints.filter((mint) => snapshots.has(mint)).length
      if (pricingExpected && mints.length > 0 && pricedCount === 0) {
        throw new UpstreamError('coingecko', 'no token could be priced')
      }
      const portfolio = buildPortfolio({
        wallet,
        balances: held,
        snapshots,
        rules: config.portfolio,
        now: new Date(now()),
      })
      if (!pricingExpected || pricedCount === mints.length) cache.set(wallet, portfolio)
      return portfolio
    },
  }
}
