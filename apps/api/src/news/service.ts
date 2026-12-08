import type { NewsFeed } from '@angler-pocket/shared'

import type { AnglerNewsItem } from './angler-schema'
import { mapNewsItem } from './map'
import type { Market, PriceSeries, TokenInfo } from './market'
import { reactionFor } from './reaction'
import { settleAll } from './settle'
import type { NewsSource } from './source'

export const DEFAULT_NEWS_LIMIT = 20
export const MAX_NEWS_LIMIT = 50

export type NewsDeps = { source: NewsSource; market: Market }

type Subject = TokenInfo & { symbol: string }

function hasNews(token: TokenInfo | null): token is Subject {
  return token !== null && token.symbol !== null && !token.stablecoin
}

function newestFirst(a: AnglerNewsItem, b: AnglerNewsItem): number {
  return Date.parse(b.published_at) - Date.parse(a.published_at)
}

/** A price failure must not take the news down: the item goes out without a reaction. */
async function seriesOf(deps: NewsDeps, subject: Subject): Promise<PriceSeries | null> {
  try {
    return await deps.market.prices.series(subject)
  } catch (error) {
    console.warn(`price series failed: ${error instanceof Error ? error.message : 'unknown error'}`)
    return null
  }
}

/** The reaction of an item is the move of the first requested token that the item mentions. */
async function feedFor(deps: NewsDeps, subjects: Subject[], limit: number): Promise<NewsFeed> {
  const pages = await settleAll(
    subjects.map((subject) => deps.source.latest(subject.symbol, limit)),
    'news fetch',
  )
  const unique = new Map(pages.flatMap((page) => page ?? []).map((item) => [item.id, item]))
  const newest = [...unique.values()].sort(newestFirst).slice(0, limit)

  const subjectOf = (item: AnglerNewsItem) => subjects.find((subject) => item.coins?.includes(subject.symbol))
  const used = [...new Set(newest.map(subjectOf))].filter((subject) => subject !== undefined)
  const series = new Map(
    await Promise.all(used.map(async (subject) => [subject, await seriesOf(deps, subject)] as const)),
  )

  const items = newest.map((item) => {
    const subject = subjectOf(item)
    const reaction = subject
      ? reactionFor(subject.mint, series.get(subject) ?? null, new Date(item.published_at))
      : null
    return mapNewsItem(item, reaction)
  })
  return { items, nextCursor: null }
}

/**
 * Unknown mints and stablecoins have no news and use no slot: a wallet passes every mint it holds, and the feed covers
 * the first `maxTokens` of those that can have news. A failed token lookup drops only that token.
 */
export async function newsForMints(
  deps: NewsDeps,
  mints: string[],
  limit: number,
  maxTokens: number,
): Promise<NewsFeed> {
  const tokens = await settleAll(
    mints.map((mint) => deps.market.tokens.byMint(mint)),
    'token lookup',
  )
  return feedFor(deps, tokens.filter(hasNews).slice(0, maxTokens), limit)
}

/** Null when the mint is unknown. A stablecoin, or a token without a symbol, has an empty feed. */
export async function newsForMint(deps: NewsDeps, mint: string, limit: number): Promise<NewsFeed | null> {
  const token = await deps.market.tokens.byMint(mint)
  if (token === null) return null
  return feedFor(deps, hasNews(token) ? [token] : [], limit)
}
