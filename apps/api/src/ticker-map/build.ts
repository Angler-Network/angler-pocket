import { solanaAddressSchema, type TokenizedStock } from '@angler-pocket/shared'

import { deriveTicker, tickerKey, type AmbiguityReason } from './rules'

export type TokenizedCoin = {
  id: string
  symbol: string
  name: string
  image: string | null
}

/** A tokenized stock of the shared contract. The prices, the multiplier and the liquidity depend on the time of the read, so the map leaves them out. */
export type TickerMapRow = Omit<
  TokenizedStock,
  'priceUsd' | 'rawPriceUsd' | 'multiplier' | 'multiplierSource' | 'liquidityUsd'
> & { ticker: string }

type AmbiguousCoin = { coingeckoId: string; symbol: string; name: string; reason: AmbiguityReason }

export type TickerMap = {
  /** The tokens of a ticker, by `tickerKey`. Use `findTokens`. A read picks the most liquid one. */
  byTicker: ReadonlyMap<string, readonly TickerMapRow[]>
  ambiguous: readonly AmbiguousCoin[]
  stats: {
    /** Every coin in the tokenized stock categories. */
    coins: number
    /** The coin has a Solana mint and the ticker comes from the structure of its name and symbol. */
    mappedCleanly: number
    /** The coin has a Solana mint but no ticker can be derived from it. */
    ambiguous: number
    noSolanaMint: number
    tickers: number
    tickersWithSeveralTokens: number
  }
  builtAt: Date
}

type Derived = { coin: TokenizedCoin; mint: string; ticker: string; issuer: string }

/**
 * Only a coin with a Solana mint can be bought in the app, so the others only count. Coins that share a mint are one
 * token: with the same ticker the one with the smaller Coingecko id stays (and counts as mapped); with different
 * tickers none can be trusted.
 */
export function buildTickerMap(
  coins: readonly TokenizedCoin[],
  solanaMints: ReadonlyMap<string, string>,
  builtAt: Date,
): TickerMap {
  const ambiguous: AmbiguousCoin[] = []
  const derivedByMint = new Map<string, Derived[]>()
  let noSolanaMint = 0
  const reject = (coin: TokenizedCoin, reason: AmbiguityReason) =>
    ambiguous.push({ coingeckoId: coin.id, symbol: coin.symbol, name: coin.name, reason })

  for (const coin of coins) {
    const mint = solanaMints.get(coin.id)
    if (mint === undefined) {
      noSolanaMint += 1
      continue
    }
    const derivation = deriveTicker(coin)
    if (!derivation.ok) reject(coin, derivation.reason)
    else if (!solanaAddressSchema.safeParse(mint).success) reject(coin, 'invalid-mint')
    else derivedByMint.set(mint, [...(derivedByMint.get(mint) ?? []), { coin, mint, ...derivation }])
  }

  const byTicker = new Map<string, TickerMapRow[]>()
  let mappedCleanly = 0
  for (const group of derivedByMint.values()) {
    if (new Set(group.map((derived) => tickerKey(derived.ticker))).size > 1) {
      for (const { coin } of group) reject(coin, 'duplicate-mint')
      continue
    }
    mappedCleanly += group.length
    const [winner] = [...group].sort((a, b) => a.coin.id.localeCompare(b.coin.id))
    if (winner === undefined) continue
    const row: TickerMapRow = {
      ticker: winner.ticker,
      mint: winner.mint,
      symbol: winner.coin.symbol,
      name: winner.coin.name,
      issuer: winner.issuer,
      logoUrl: winner.coin.image,
    }
    const key = tickerKey(winner.ticker)
    byTicker.set(key, [...(byTicker.get(key) ?? []), row])
  }

  return {
    byTicker,
    ambiguous,
    stats: {
      coins: coins.length,
      mappedCleanly,
      ambiguous: ambiguous.length,
      noSolanaMint,
      tickers: byTicker.size,
      tickersWithSeveralTokens: [...byTicker.values()].filter((rows) => rows.length > 1).length,
    },
    builtAt,
  }
}

/**
 * The tokens of an equity ticker as a source writes it: `BF.B`, `BF-B` and `BFB` find the same tokens. The key has no
 * separator, so `BP.L` (London) finds the token of `BPL`. Pass only tickers that are verified US listings, the SEC
 * `company_tickers.json` check of the After Hours feed.
 */
export function findTokens(map: TickerMap, ticker: string): readonly TickerMapRow[] {
  return map.byTicker.get(tickerKey(ticker)) ?? []
}
