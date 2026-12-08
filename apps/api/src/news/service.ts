import type { NewsFeed } from '@angler-pocket/shared'

import type { AnglerNewsItem } from './angler-schema'
import { mapNewsItem } from './map'
import type { Market, TokenInfo } from './market'
import { reactionFor } from './reaction'
import type { NewsSource } from './source'

export type NewsDeps = { source: NewsSource; market: Market }

/** A symbol to fetch news for, with its token when the market knows it (the reaction needs the token). */
type Subject = { symbol: string; token: TokenInfo | null }

function newestFirst(a: AnglerNewsItem, b: AnglerNewsItem): number {
  return Date.parse(b.published_at) - Date.parse(a.published_at)
}

async function feedFor(deps: NewsDeps, subjects: Subject[], limit: number): Promise<NewsFeed> {
  const pages = await Promise.all(subjects.map((subject) => deps.source.latest(subject.symbol, limit)))
  const unique = new Map(pages.flat().map((item) => [item.id, item]))
  const newest = [...unique.values()].sort(newestFirst).slice(0, limit)

  const items = await Promise.all(
    newest.map(async (item) => {
      const token = subjects.find((subject) => item.coins?.includes(subject.symbol))?.token
      const reaction = token ? await reactionFor(deps.market.prices, token, new Date(item.published_at)) : null
      return mapNewsItem(item, reaction)
    }),
  )
  return { items, nextCursor: null }
}

/** The reaction of an item is the move of the first requested symbol that the item mentions. */
export async function newsForSymbols(deps: NewsDeps, symbols: string[], limit: number): Promise<NewsFeed> {
  const tokens = await Promise.all(symbols.map((symbol) => deps.market.tokens.bySymbol(symbol)))
  const subjects = symbols.map((symbol, index) => ({ symbol, token: tokens[index] ?? null }))
  return feedFor(
    deps,
    subjects.filter((subject) => subject.token?.stablecoin !== true),
    limit,
  )
}

/** Null when the mint is unknown. A stablecoin mint has an empty feed. */
export async function newsForMint(deps: NewsDeps, mint: string, limit: number): Promise<NewsFeed | null> {
  const token = await deps.market.tokens.byMint(mint)
  if (!token) return null
  return feedFor(deps, token.stablecoin ? [] : [{ symbol: token.symbol, token }], limit)
}
