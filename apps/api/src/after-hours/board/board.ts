import { boardSchema, type AfterHoursItem, type Board, type BoardEntry } from '@angler-pocket/shared'

import { readCandles } from '../../coingecko/read-candles'
import type { Config } from '../../core/config'
import { TOKENIZED_STOCK_EXCHANGE } from '../../market/exchange'
import type { MarketState } from '../../market/state'
import { hourlySeries } from '../../news/coingecko-market'
import { computeReaction } from '../../news/story/reaction'
import { createRefreshing } from '../../core/refreshing'
import { allVenuesOf, createStockGuard } from '../../stock-guard/guard'
import { mostLiquid, tokenOf } from '../../ticker-map/choose'
import { companyOf, tickerKey } from '../../ticker-map/rules'
import type { TickerMapRow } from '../../ticker-map/build'
import { UpstreamError } from '../../core/upstream'
import { isDeepPool, rankBoard } from './board-order'
import type { AfterHoursDeps } from '../deps'
import { marketOf } from '../service'
import { sinceCloseSeries } from './sparkline'

const MS_PER_SECOND = 1000

/** What the board reads of the feed: the stories, to count those since the close. */
type StoryFeed = { items: readonly Pick<AfterHoursItem, 'ticker' | 'publishedAt'>[] }
type BoardDeps = Pick<AfterHoursDeps, 'now' | 'mappedTokens' | 'snapshots' | 'referencePrices' | 'candles'>
type MarketStateOf = (exchange: typeof TOKENIZED_STOCK_EXCHANGE, at: Date) => MarketState

function byTicker(rows: readonly TickerMapRow[]): Map<string, TickerMapRow[]> {
  const grouped = new Map<string, TickerMapRow[]>()
  for (const row of rows) grouped.set(tickerKey(row.ticker), [...(grouped.get(tickerKey(row.ticker)) ?? []), row])
  return grouped
}

function storiesByTicker(feed: StoryFeed, since: Date): Map<string, number> {
  const counts = new Map<string, number>()
  for (const item of feed.items) {
    if (Date.parse(item.publishedAt) < since.getTime()) continue
    counts.set(tickerKey(item.ticker), (counts.get(tickerKey(item.ticker)) ?? 0) + 1)
  }
  return counts
}

/**
 * Every tokenized stock of the ticker map that has a reliable price (the stock guard) and a move since the last close,
 * the deep pools first and each group by the largest move (`rankBoard`), each with the prices since the close for a sparkline and the count of stories since the close.
 * The candles are the hourly ones of the feed, so the two read them once. The board is built from the news of the feed,
 * is shared by every client and is served stale while it is built again.
 */
export function createBoardService(
  config: Config,
  deps: BoardDeps,
  feed: () => Promise<StoryFeed>,
  marketState: MarketStateOf,
) {
  const { degradedTtlSeconds, cacheTtlSeconds, boardSparklinePoints, boardDeepPoolUsd } = config.afterHours
  const guard = createStockGuard(deps, config.afterHours)

  async function build(): Promise<{ board: Board; degraded: boolean }> {
    const asOf = deps.now()
    const state = marketState(TOKENIZED_STOCK_EXCHANGE, asOf)
    const grouped = byTicker(await deps.mappedTokens())
    const snapshots = await deps.snapshots([...grouped.values()].flatMap((rows) => rows.map((row) => row.mint)))
    const chosen = [...grouped.values()].flatMap((rows) => {
      const token = mostLiquid(rows, snapshots)
      return token === undefined ? [] : [token]
    })
    const assessment = await guard.assess(chosen.map((token) => token.mint))
    const reliable = chosen.filter(
      (token) => !assessment.unreadable.has(token.mint) && !assessment.unreliable.has(token.mint),
    )
    const read = await readCandles(
      'board',
      reliable.map((token) => token.mint),
      (mint) => deps.candles(mint),
    )
    const storyFeed = await feed().catch((error: unknown) => {
      console.warn(`board: the feed is not available, no story counts (${String(error)})`)
      return null
    })
    const stories = storyFeed === null ? new Map<string, number>() : storiesByTicker(storyFeed, state.lastClose)

    const items: BoardEntry[] = []
    let noMove = 0
    for (const row of reliable) {
      const series = hourlySeries(read.candles.get(row.mint) ?? null)
      const token = tokenOf(row, snapshots.get(row.mint))
      // The move is read against the price the row shows: on a thin pool the last candle can be older than the snapshot.
      const reaction =
        series === null
          ? null
          : computeReaction(row.mint, series.priceAt(state.lastClose), token.priceUsd ?? series.priceNow)
      const candles = read.candles.get(row.mint)
      if (reaction === null || !candles) {
        noMove += 1
        continue
      }
      const allVenues = allVenuesOf(token.priceUsd, assessment.references.get(row.mint), config.afterHours)
      items.push({
        ticker: row.ticker,
        company: companyOf(row.name),
        logoUrl: row.logoUrl,
        token,
        priceAtLastCloseUsd: reaction.priceAtPublishUsd,
        moveSinceLastClosePct: reaction.changePct,
        series: sinceCloseSeries(candles, state.lastClose, reaction.priceAtPublishUsd, boardSparklinePoints),
        storiesSinceClose: stories.get(tickerKey(row.ticker)) ?? 0,
        allVenues,
        deepPool: isDeepPool({ token, allVenues }, boardDeepPoolUsd),
      })
    }

    const parsed = boardSchema.safeParse({
      items: rankBoard(items),
      market: marketOf(state),
      asOf: asOf.toISOString(),
      deepPoolUsd: boardDeepPoolUsd,
    })
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
      throw new UpstreamError('board', `board failed validation: ${fields}`)
    }
    console.log(
      `board: ${grouped.size} tickers, ${chosen.length} with a pool, ${assessment.unreliable.size} with no reliable price, ` +
        `${assessment.unreadable.size} not read, ${noMove} with no move since the close, ${items.length} on the board; ` +
        `reference prices ${assessment.referenceFailed ? 'not read' : 'read'}; ${read.failed} candle reads failed`,
    )
    return {
      board: parsed.data,
      degraded: read.failed > 0 || assessment.unreadable.size > 0 || assessment.referenceFailed || storyFeed === null,
    }
  }

  const board = createRefreshing({
    label: 'board',
    ttlMs: cacheTtlSeconds * MS_PER_SECOND,
    degraded: { when: ({ degraded }) => degraded, ttlMs: degradedTtlSeconds * MS_PER_SECOND },
    build,
  })

  return { board: async () => (await board.get()).board }
}

export type BoardService = ReturnType<typeof createBoardService>
