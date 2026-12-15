import type { NewsFeed } from '@angler-pocket/shared'

import type { AnglerNewsItem } from '../angler/schema'
import { mapNewsItem } from './map'
import type { Market, PriceSeries, TokenInfo } from './market-types'
import { reactionFor } from './story/reaction'
import { headlineAbout } from './story/story-about'
import { settleAll } from './settle'
import type { NewsSource } from '../angler/source'

export const DEFAULT_NEWS_LIMIT = 20
export const MAX_NEWS_LIMIT = 50

export type NewsDeps = {
  source: NewsSource
  market: Market
  /** The clock that the age of a story is measured by. Demo mode reads the time of the recording, as the other routes do. */
  now?: () => number
}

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
async function feedFor(deps: NewsDeps, subjects: Subject[], limit: number, since?: Date): Promise<NewsFeed> {
  const pages = await settleAll(
    subjects.map((subject) => deps.source.latest(subject.symbol, limit)),
    'news fetch',
  )
  const unique = new Map(pages.flatMap((page) => page ?? []).map((item) => [item.id, item]))

  // A story of a tokenized stock must name the company, as in the After Hours feed; one of a coin is as Angler tags it.
  const matching = (item: AnglerNewsItem) => subjects.filter((subject) => item.coins?.includes(subject.symbol))
  const subjectOf = (item: AnglerNewsItem) =>
    matching(item).find((subject) => subject.company === undefined || headlineAbout(item, subject.company) !== null)
  const about = [...unique.values()].filter((item) => matching(item).length === 0 || subjectOf(item) !== undefined)
  const recent = about.filter((item) => since === undefined || Date.parse(item.published_at) >= since.getTime())
  const newest = recent.sort(newestFirst).slice(0, limit)

  const used = [...new Set(newest.map(subjectOf))].filter((subject) => subject !== undefined)
  const series = new Map(
    await Promise.all(used.map(async (subject) => [subject, await seriesOf(deps, subject)] as const)),
  )

  const items = newest.map((item) => {
    const subject = subjectOf(item)
    const reaction = subject
      ? reactionFor(subject.mint, series.get(subject) ?? null, new Date(item.published_at))
      : null
    return mapNewsItem(item, reaction, subject?.company)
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

/**
 * Null when the mint is unknown. A stablecoin, or a token without a symbol, has an empty feed. Items published before
 * `since` are left out.
 */
export async function newsForMint(deps: NewsDeps, mint: string, limit: number, since?: Date): Promise<NewsFeed | null> {
  const token = await deps.market.tokens.byMint(mint)
  if (token === null) return null
  return feedFor(deps, hasNews(token) ? [token] : [], limit, since)
}
