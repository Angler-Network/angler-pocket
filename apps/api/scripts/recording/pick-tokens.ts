import { SYMBOL_PATTERN } from '../../src/news/symbol'
import type { DemoToken } from '../../src/news/demo/schema'
import type { MarketCoin } from './coingecko'

/** The top coins by market cap, without the ids that Coingecko lists in a category of coins that are not an asset of their own. */
export function pickCoins(ecosystem: MarketCoin[], excludedIds: Set<string>, limit: number): MarketCoin[] {
  const seen = new Set<string>()
  return ecosystem
    .filter((coin) => !excludedIds.has(coin.id))
    .sort((a, b) => (b.market_cap ?? 0) - (a.market_cap ?? 0))
    .filter((coin) => {
      const symbol = coin.symbol.toUpperCase()
      if (!SYMBOL_PATTERN.test(symbol) || seen.has(symbol)) return false
      seen.add(symbol)
      return true
    })
    .slice(0, limit)
}

export function toDemoToken(coin: MarketCoin, mint: string | null, stablecoin: boolean): DemoToken {
  return { symbol: coin.symbol.toUpperCase(), name: coin.name, mint, stablecoin }
}
