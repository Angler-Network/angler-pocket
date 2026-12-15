import {
  afterHoursFeedSchema,
  type AfterHoursFeed,
  type AllVenues,
  type AfterHoursItem,
  type OhlcvCandle,
  type PriceReaction,
  type TokenizedStock,
  type UnreliableStory,
} from '@angler-pocket/shared'

import { readCandles } from '../coingecko/read-candles'
import { TtlCache } from '../core/cache'
import type { Config } from '../core/config'
import { TOKENIZED_STOCK_EXCHANGE } from '../market/exchange'
import { bellPrice } from '../gap/bell'
import { MarketCalendarRangeError, type MarketState } from '../market/state'
import { hourlySeries } from '../news/coingecko-market'
import type { PriceSeries } from '../news/market-types'
import { publisherOf } from '../news/story/publisher'
import { computeReaction } from '../news/story/reaction'
import { mostLiquid, tokenOf } from '../ticker-map/choose'
import { allVenuesOf, createStockGuard } from '../stock-guard/guard'
import { UpstreamError } from '../core/upstream'
import type { AfterHoursDeps } from './deps'
import { pickCompanies, type CompanyPick } from './pick'

const MS_PER_HOUR = 3_600_000
const MS_PER_SECOND = 1000
const MS_PER_MINUTE = 60_000
const CACHE_KEY = 'after-hours'

type MarketStateOf = (exchange: typeof TOKENIZED_STOCK_EXCHANGE, at: Date) => MarketState

function moveSince(mint: string, series: PriceSeries | null, at: Date): number | null {
  return series === null ? null : (computeReaction(mint, series.priceAt(at), series.priceNow)?.changePct ?? null)
}

/**
 * The moves around the latest opening bell: the overnight one (open exchange only) and the session's own. The price at
 * the bell is the open of the quarter-hour candle that starts there; without it (no candle, a failed read, demo mode)
 * there is no move, not one measured from the hour before.
 */
function sessionMoves(
  mint: string,
  series: PriceSeries | null,
  bell: OhlcvCandle[] | null | undefined,
  state: MarketState,
): Pick<Moves, 'toOpenPct' | 'sessionPct'> {
  const atOpen = bellPrice(bell, state.lastOpen)
  if (series === null || atOpen === null) return { toOpenPct: null, sessionPct: null }
  const reaction = (from: number | null, to: number | null) => computeReaction(mint, from, to)?.changePct ?? null
  return state.open
    ? { toOpenPct: reaction(series.priceAt(state.lastClose), atOpen), sessionPct: reaction(atOpen, series.priceNow) }
    : { toOpenPct: null, sessionPct: reaction(atOpen, series.priceAt(state.lastClose)) }
}

/** The reaction since the last close always exists for an item: a story without it is not in the feed. */
type Moves = {
  sinceLastClose: PriceReaction
  sinceClosePct: number | null
  sincePublishPct: number | null
  toOpenPct: number | null
  sessionPct: number | null
}

export function marketOf(state: MarketState): AfterHoursFeed['items'][number]['market'] {
  return {
    exchange: TOKENIZED_STOCK_EXCHANGE,
    isOpen: state.open,
    lastCloseAt: state.lastClose.toISOString(),
    lastOpenAt: state.lastOpen.toISOString(),
    nextOpenAt: state.nextOpen.toISOString(),
    nextCloseAt: state.nextClose.toISOString(),
  }
}

/**
 * News about US listed companies that have a tokenized stock on Solana, that came out while the exchange was closed and
 * have a move since the last close to show, with the market state, that move and the move since the news, and the pool
 * liquidity. A stock without a reliable price (see the stock guard) is left out and listed in `unreliable`.
 */
export function createAfterHoursService(config: Config, deps: AfterHoursDeps, marketState: MarketStateOf) {
  const { newsLimit, windowHours, degradedTtlSeconds, sessionMoveMinutes } = config.afterHours
  const guard = createStockGuard(deps, config.afterHours)
  const cache = new TtlCache<AfterHoursFeed>(config.afterHours.cacheTtlSeconds * MS_PER_SECOND)
  // A feed that lacks some prices or checks is replaced sooner than a complete one.
  const degradedCache = new TtlCache<AfterHoursFeed>(degradedTtlSeconds * MS_PER_SECOND)
  let building: Promise<AfterHoursFeed> | undefined

  async function build(): Promise<{ feed: AfterHoursFeed; degraded: boolean }> {
    const asOf = deps.now()
    const news = await deps.news(new Date(asOf.getTime() - windowHours * MS_PER_HOUR), newsLimit)
    const { picks, notUs, noToken, roundups, passing } = await pickCompanies(deps, news, config.news)

    const mints = [...new Set(picks.flatMap((pick) => pick.tokens.map((token) => token.mint)))]
    const snapshots = await deps.snapshots(mints)
    const chosen = picks.flatMap((pick) => {
      const token = mostLiquid(pick.tokens, snapshots)
      return token === undefined ? [] : [{ pick, token }]
    })
    // A stock without a reliable price leaves before its candles are read: nothing of it is shown.
    const assessment = await guard.assess(chosen.map(({ token }) => token.mint))
    const unreliableMints = assessment.unreliable
    const unreliable: UnreliableStory[] = []
    const reliable = chosen.filter(({ pick, token }) => {
      // A stock that could not be read is neither shown nor listed as unreliable: the feed is built again soon.
      if (assessment.unreadable.has(token.mint)) return false
      const reason = unreliableMints.get(token.mint)
      if (reason === undefined) return true
      unreliable.push({ id: String(pick.item.id), ticker: pick.entity.canonical_id, company: pick.entity.name, reason })
      return false
    })
    const read = await readCandles('after hours', [...new Set(reliable.map(({ token }) => token.mint))], (mint) =>
      deps.candles(mint),
    )
    // A calendar that does not reach asOf is an operator error for the whole feed, not for one item.
    const nowState = marketState(TOKENIZED_STOCK_EXCHANGE, asOf)
    // The price at the bell is read only while it is shown: during the session and just after the close.
    const showsSession =
      nowState.open || asOf.getTime() - nowState.lastClose.getTime() < sessionMoveMinutes * MS_PER_MINUTE
    const bells = showsSession
      ? await readCandles('after hours bell', [...read.candles.keys()], (mint) =>
          deps.bellCandle(mint, nowState.lastOpen),
        )
      : null
    const failed = read.failed + (bells?.failed ?? 0)
    const series = new Map([...read.candles].map(([mint, candles]) => [mint, hourlySeries(candles)]))

    const now = marketOf(nowState)
    const items: AfterHoursItem[] = []
    let outOfCalendar = 0
    let openAtPublish = 0
    let noMove = 0
    for (const { pick, token } of reliable) {
      const published = new Date(pick.item.published_at)
      let atPublish: MarketState
      try {
        atPublish = marketState(TOKENIZED_STOCK_EXCHANGE, published)
      } catch (error) {
        if (!(error instanceof MarketCalendarRangeError)) throw error
        outOfCalendar += 1
        continue
      }
      // A story from the open hours has a regular-session price to react to: it is not what this feed is for.
      if (atPublish.open) {
        openAtPublish += 1
        continue
      }
      const prices = series.get(token.mint) ?? null
      const sinceLastClose =
        prices === null ? null : computeReaction(token.mint, prices.priceAt(nowState.lastClose), prices.priceNow)
      // No move since the close means no pool to read it from, or one too young: the card would say nothing about the chain.
      if (sinceLastClose === null) {
        noMove += 1
        continue
      }
      const moves = {
        sinceLastClose,
        sinceClosePct: moveSince(token.mint, prices, atPublish.lastClose),
        sincePublishPct: moveSince(token.mint, prices, published),
        ...sessionMoves(token.mint, prices, bells?.candles.get(token.mint), nowState),
      }
      const stock = tokenOf(token, snapshots.get(token.mint))
      const allVenues = allVenuesOf(stock.priceUsd, assessment.references.get(token.mint), config.afterHours)
      items.push(itemOf(pick, stock, atPublish, now, moves, allVenues))
    }

    const parsed = afterHoursFeedSchema.safeParse({ items: newestFirst(items), unreliable, asOf: asOf.toISOString() })
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
      throw new UpstreamError('after-hours', `feed failed validation: ${fields}`)
    }
    console.log(
      `after hours: ${news.length} news read, ${picks.length + noToken} about US companies, ${picks.length} with a token, ` +
        `${items.length} in the feed; left out: ${notUs} non-US, ` +
        `${noToken} no token, ${outOfCalendar} outside the calendar, ${openAtPublish} published while the market was open, ` +
        `${noMove} with no move since the close, ${roundups} roundups, ${passing} passing mentions, ` +
        `${unreliable.length} stories of ${unreliableMints.size} stocks with no reliable price; ${assessment.unreadable.size} stocks not read, reference prices ` +
        `${assessment.referenceFailed ? 'not read' : 'read'}; ${failed} candle reads failed`,
    )
    return { feed: parsed.data, degraded: failed > 0 || assessment.unreadable.size > 0 || assessment.referenceFailed }
  }

  return {
    feed(): Promise<AfterHoursFeed> {
      const cached = cache.get(CACHE_KEY) ?? degradedCache.get(CACHE_KEY)
      if (cached) return Promise.resolve(cached)
      building ??= build()
        .then(({ feed, degraded }) => {
          ;(degraded ? degradedCache : cache).set(CACHE_KEY, feed)
          return feed
        })
        .finally(() => {
          building = undefined
        })
      return building
    },
  }
}

function itemOf(
  { item, entity, title }: CompanyPick,
  token: TokenizedStock,
  atPublish: MarketState,
  market: AfterHoursItem['market'],
  { sinceLastClose, sinceClosePct, sincePublishPct, toOpenPct, sessionPct }: Moves,
  allVenues: AllVenues | null,
): AfterHoursItem {
  return {
    id: String(item.id),
    title,
    summary: item.summary_short ?? null,
    url: item.url ?? null,
    source: publisherOf(item),
    publishedAt: new Date(item.published_at).toISOString(),
    importance: item.importance_score ?? null,
    ticker: entity.canonical_id,
    company: entity.name,
    closedAtPublish: !atPublish.open,
    market,
    token,
    closeBeforePublishAt: atPublish.lastClose.toISOString(),
    priceAtLastCloseUsd: sinceLastClose.priceAtPublishUsd,
    moveSinceLastClosePct: sinceLastClose.changePct,
    moveSinceClosePct: sinceClosePct,
    moveSincePublishPct: sincePublishPct,
    moveToOpenPct: toOpenPct,
    moveSessionPct: sessionPct,
    allVenues,
    thinLiquidity: false,
  }
}

/** The app shows one card per ticker, led by the first story of the ticker in this order, so the order picks the lead story. */
function newestFirst(items: readonly AfterHoursItem[]): AfterHoursItem[] {
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
}

export type AfterHoursService = ReturnType<typeof createAfterHoursService>
