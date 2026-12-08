import type { Holding, NewsItem } from '@angler-pocket/shared'

export type NewsToken = Pick<Holding, 'mint' | 'symbol'>

/** The portfolio is sorted by value, so the cap keeps the biggest positions. */
export function heldMints(holdings: readonly Pick<Holding, 'mint'>[], max: number): string[] {
  return [...new Set(holdings.map((holding) => holding.mint))].slice(0, max)
}

export function sortNewestFirst(items: readonly NewsItem[]): NewsItem[] {
  return [...items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

/**
 * The reaction names the token it was measured for, so that match is exact. Coin tags are symbols, which are not
 * unique, so they only decide when the item carries no reaction.
 */
export function mentionsToken(item: NewsItem, token: NewsToken): boolean {
  if (item.reaction !== null) return item.reaction.mint === token.mint
  const symbol = token.symbol.toUpperCase()
  return item.coins.some((coin) => coin.toUpperCase() === symbol)
}

/** One chip per requested token that has at least one item, in portfolio order. */
export function filterTokens(
  holdings: readonly Holding[],
  mints: readonly string[],
  items: readonly NewsItem[],
): NewsToken[] {
  const requested = new Set(mints)
  return holdings
    .filter((holding) => requested.has(holding.mint))
    .filter((holding) => items.some((item) => mentionsToken(item, holding)))
    .map(({ mint, symbol }) => ({ mint, symbol }))
}

export function filterItems(items: readonly NewsItem[], token: NewsToken | null): NewsItem[] {
  return token === null ? [...items] : items.filter((item) => mentionsToken(item, token))
}
