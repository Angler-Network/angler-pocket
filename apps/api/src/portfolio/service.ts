import type { Portfolio } from '@angler-pocket/shared'

import { TtlCache } from '../core/cache'
import type { Config } from '../core/config'
import type { Market } from '../coingecko/market/market'
import type { BalanceReader } from '../solana/balances'
import { SKR_MINT } from '../solana/constants'
import { UpstreamError } from '../core/upstream'
import { buildPortfolio } from './math'
import type { RawBalance } from '../core/token-types'
import { MS_PER_SECOND } from '../core/time'

// Zero balances are not worth a price lookup; the cap bounds the Coingecko calls one wallet can cost. SKR goes first,
// so the cap cannot cut it.
function selectHeld(balances: readonly RawBalance[], maxTokens: number): RawBalance[] {
  const held = balances.filter((balance) => Number.isFinite(balance.amount) && balance.amount > 0)
  const byMint = [...new Set(held.map((balance) => balance.mint))].sort(
    (a, b) => Number(b === SKR_MINT) - Number(a === SKR_MINT),
  )
  const mints = new Set(byMint.slice(0, maxTokens))
  return held.filter((balance) => mints.has(balance.mint))
}

type Result = { portfolio: Portfolio; complete: boolean }

export function createPortfolioService(
  config: Config,
  balances: BalanceReader,
  market: Pick<Market, 'snapshots'>,
  now = Date.now,
) {
  const cache = new TtlCache<Result>(config.cacheTtlSeconds * MS_PER_SECOND, now)
  const pricingExpected = config.coingecko.apiKey !== undefined

  async function compute(wallet: string): Promise<Result> {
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
    return { portfolio, complete: !pricingExpected || pricedCount === mints.length }
  }

  return {
    async get(wallet: string): Promise<Portfolio> {
      const { portfolio } = await cache.load(
        wallet,
        () => compute(wallet),
        (result) => result.complete,
      )
      return portfolio
    },
  }
}

export type PortfolioService = ReturnType<typeof createPortfolioService>
