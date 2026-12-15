import type { Config } from '../../src/core/config'
import type { Market } from '../../src/coingecko/market/market'
import { createTickerMap } from '../../src/ticker-map/service'
import type { CoingeckoClient } from '../../src/coingecko/client'
import type { TickerMapRow } from '../../src/ticker-map/build'
import { mostLiquid } from '../../src/ticker-map/choose'

type FitToken = { ticker: string; mint: string; symbol: string; pool: string; liquidityUsd: number }

/**
 * The tokenized stocks with a deep pool: for each ticker of the ticker map its token with the deepest top pool, kept when
 * that pool holds at least `BOARD_DEEP_POOL_USD`. The same rule as the first group of Movers, read from the same map.
 */
export async function deepPoolTokens(
  config: Config,
  client: Pick<CoingeckoClient, 'categoryCoins' | 'solanaMints'>,
  market: Pick<Market, 'snapshots'>,
): Promise<FitToken[]> {
  const map = await createTickerMap(config, client).get()
  const rows: TickerMapRow[] = [...map.byTicker.values()].flat()
  const snapshots = await market.snapshots(rows.map((row) => row.mint))
  const tokens: FitToken[] = []
  for (const group of map.byTicker.values()) {
    const row = mostLiquid(group, snapshots)
    const snapshot = row === undefined ? undefined : snapshots.get(row.mint)
    const liquidityUsd = snapshot?.topPoolReserveUsd ?? 0
    if (row !== undefined && snapshot?.topPoolAddress && liquidityUsd >= config.afterHours.boardDeepPoolUsd) {
      tokens.push({
        ticker: row.ticker,
        mint: row.mint,
        symbol: row.symbol,
        pool: snapshot.topPoolAddress,
        liquidityUsd,
      })
    }
  }
  return tokens.sort((a, b) => b.liquidityUsd - a.liquidityUsd)
}
