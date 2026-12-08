import { solanaAddressSchema, type TokenizedStock } from '@angler-pocket/shared'

import { ALL_ISSUERS_CATEGORY, deriveTicker, ISSUER_CATEGORIES, tickerKey, type AmbiguityReason } from './rules'

export type TokenizedCoin = {
  id: string
  symbol: string
  name: string
  image: string | null
  /** The Coingecko categories that list the coin. */
  categories: readonly string[]
}

/** A tokenized stock of the shared contract. The price and the liquidity depend on the time of the read, so the map leaves them out. */
export type TickerMapRow = Omit<TokenizedStock, 'priceUsd' | 'liquidityUsd'> & { ticker: string }

export type AmbiguousCoin = { coingeckoId: string; symbol: string; name: string; reason: AmbiguityReason }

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

/** Only a coin with a Solana mint can be bought in the app, so the others only count. */
export function buildTickerMap(
  coins: readonly TokenizedCoin[],
  solanaMints: ReadonlyMap<string, string>,
  builtAt: Date,
): TickerMap {
  const byTicker = new Map<string, TickerMapRow[]>()
  const seenMints = new Set<string>()
  const ambiguous: AmbiguousCoin[] = []
  let noSolanaMint = 0
  let mappedCleanly = 0

  for (const coin of coins) {
    const mint = solanaMints.get(coin.id)
    if (mint === undefined) {
      noSolanaMint += 1
      continue
    }
    const derivation = deriveTicker(coin)
    const reject = (reason: AmbiguityReason) =>
      ambiguous.push({ coingeckoId: coin.id, symbol: coin.symbol, name: coin.name, reason })
    if (!derivation.ok) reject(derivation.reason)
    else if (!solanaAddressSchema.safeParse(mint).success) reject('invalid-mint')
    else if (seenMints.has(mint)) reject('duplicate-mint')
    else {
      seenMints.add(mint)
      mappedCleanly += 1
      const row: TickerMapRow = {
        ticker: derivation.ticker,
        mint,
        symbol: coin.symbol,
        name: coin.name,
        issuer: ISSUER_CATEGORIES.find((category) => coin.categories.includes(category)) ?? ALL_ISSUERS_CATEGORY,
        logoUrl: coin.image,
      }
      const key = tickerKey(derivation.ticker)
      byTicker.set(key, [...(byTicker.get(key) ?? []), row])
    }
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

/** The tokens of an equity ticker as a source writes it: `BF.B`, `BF-B` and `BFB` find the same tokens. */
export function findTokens(map: TickerMap, ticker: string): readonly TickerMapRow[] {
  return map.byTicker.get(tickerKey(ticker)) ?? []
}
