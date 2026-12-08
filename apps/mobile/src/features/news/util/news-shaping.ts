import type { Holding, NewsItem } from '@angler-pocket/shared'

export type NewsToken = Pick<Holding, 'mint' | 'symbol'>

/**
 * Every held mint, in a fixed order. The portfolio is sorted by value, and a price move would reorder it, which would
 * change the query key and the token each item's reaction is measured for.
 */
export function heldMints(holdings: readonly Pick<Holding, 'mint'>[]): string[] {
  return [...new Set(holdings.map((holding) => holding.mint))].sort()
}

/** One filter chip per held token, in portfolio order (biggest first), at most `max`. */
export function chipTokens(holdings: readonly Holding[], max: number): NewsToken[] {
  const seen = new Set<string>()
  const tokens: NewsToken[] = []
  for (const { mint, symbol } of holdings) {
    if (seen.has(mint) || tokens.length === max) continue
    seen.add(mint)
    tokens.push({ mint, symbol })
  }
  return tokens
}

/** Symbols by mint, to name the token of a reaction. */
export function symbolsByMint(holdings: readonly Pick<Holding, 'mint' | 'symbol'>[]): Map<string, string> {
  return new Map(holdings.map((holding) => [holding.mint, holding.symbol]))
}

export function sortNewestFirst(items: readonly NewsItem[]): NewsItem[] {
  return [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}
