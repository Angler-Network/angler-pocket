import type { AfterHoursFeed, Board } from '@angler-pocket/shared'

import type { Config } from '../config'
import { pickStories } from './alert-pick'
import { NO_PLATES, type Plates, toPlates } from './plates'

/** A stock of the band of logos: its ticker, company, logo and move on Solana since the last close. */
export type MarqueeStock = { ticker: string; company: string; logoUrl: string | null; movePct: number }

/** A story as an alert card: the ticker, the headline and the move of the stock since the close or since the news. */
export type AlertCard = {
  ticker: string
  headline: string
  source: string | null
  movePct: number
  since: 'close' | 'news'
}

export type LandingMarket = { stocks: MarqueeStock[]; alerts: AlertCard[]; plates: Plates }

type MarketReads = { board: () => Promise<Board>; feed: () => Promise<AfterHoursFeed> }

const NOTHING: LandingMarket = { stocks: [], alerts: [], plates: NO_PLATES }

/** The value of `read`, or null when it fails or takes longer than `timeoutMs`: the page never waits on the market. */
async function within<T>(read: () => Promise<T>, timeoutMs: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null)
    }, timeoutMs)
  })
  try {
    return await Promise.race([read().catch(() => null), timeout])
  } finally {
    clearTimeout(timer)
  }
}

/** The stocks and stories the page shows, from a board and a feed that may be missing. */
export function toLandingMarket(
  board: Board | null,
  feed: AfterHoursFeed | null,
  limits: Pick<
    Config['landing'],
    'marqueeStocks' | 'alertCards' | 'plateRows' | 'quoteTicker' | 'alertMinMovePct' | 'alertSkipPatterns'
  >,
): LandingMarket {
  const stocks = (board?.items ?? []).slice(0, limits.marqueeStocks).map((entry) => ({
    ticker: entry.ticker,
    company: entry.company,
    logoUrl: entry.logoUrl ?? entry.token.logoUrl,
    movePct: entry.moveSinceLastClosePct,
  }))
  const stories = pickStories(feed?.items ?? [], limits)
  const alerts = stories.slice(0, limits.alertCards).map(({ item, movePct, since }) => ({
    ticker: item.ticker,
    headline: item.title,
    source: item.source,
    movePct,
    since,
  }))
  const market = board?.market ?? feed?.items[0]?.market ?? null
  return {
    stocks,
    alerts,
    plates: toPlates(
      board,
      market,
      stories.map((story) => story.item),
      limits,
    ),
  }
}

/** Reads the board and the feed the API already builds, each within the timeout of the page. */
export function createLandingMarket(reads: MarketReads, landing: Config['landing']): () => Promise<LandingMarket> {
  return async () => {
    const [board, feed] = await Promise.all([
      within(reads.board, landing.marketTimeoutMs),
      within(reads.feed, landing.marketTimeoutMs),
    ])
    return board === null && feed === null ? NOTHING : toLandingMarket(board, feed, landing)
  }
}
