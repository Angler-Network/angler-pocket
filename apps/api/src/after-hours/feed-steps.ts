import {
  afterHoursFeedSchema,
  type AfterHoursFeed,
  type AfterHoursItem,
  type AllVenues,
  type OhlcvCandle,
  type PriceReaction,
  type TokenizedStock,
  type UnreliableStory,
} from '@angler-pocket/shared'

import { readCandles } from '../coingecko/read-candles'
import type { SnapshotMap } from '../core/token-types'
import { UpstreamError } from '../core/upstream'
import { bellPrice } from '../gap/bell'
import { TOKENIZED_STOCK_EXCHANGE } from '../market/exchange'
import { MarketCalendarRangeError, type MarketState } from '../market/state'
import type { PriceSeries } from '../news/market-types'
import { publisherOf } from '../news/story/publisher'
import { computeReaction } from '../news/story/reaction'
import { allVenuesOf, type Assessment, type GuardSettings } from '../stock-guard/guard'
import { mostLiquid, tokenOf } from '../ticker-map/choose'
import type { TickerMapRow } from '../ticker-map/build'
import type { AfterHoursDeps } from './deps'
import type { CompanyPick } from './pick'

const MS_PER_MINUTE = 60_000

export type MarketStateOf = (exchange: typeof TOKENIZED_STOCK_EXCHANGE, at: Date) => MarketState

type Chosen = { pick: CompanyPick; token: TickerMapRow }

type CandleReads = Awaited<ReturnType<typeof readCandles>>

/** The reaction since the last close always exists for an item: a story without it is not in the feed. */
type Moves = {
  sinceLastClose: PriceReaction
  sinceClosePct: number | null
  sincePublishPct: number | null
  toOpenPct: number | null
  sessionPct: number | null
}

export type ItemCounts = { outOfCalendar: number; openAtPublish: number; noMove: number }

export type FeedCounts = ItemCounts & {
  news: number
  picks: number
  noToken: number
  notUs: number
  roundups: number
  passing: number
  items: number
  unreliable: number
  unreliableStocks: number
  unreadable: number
  referenceFailed: boolean
  failed: number
}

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

/** The mints of the tokens of the picked companies, each once. */
export function mintsOf(picks: readonly CompanyPick[]): string[] {
  return [...new Set(picks.flatMap((pick) => pick.tokens.map((token) => token.mint)))]
}

/** The most liquid token of each picked company; a company with no token is left out. */
export function chooseTokens(picks: readonly CompanyPick[], snapshots: SnapshotMap): Chosen[] {
  return picks.flatMap((pick) => {
    const token = mostLiquid(pick.tokens, snapshots)
    return token === undefined ? [] : [{ pick, token }]
  })
}

/** A stock without a reliable price leaves before its candles are read: nothing of it is shown. */
export function splitReliable(
  chosen: readonly Chosen[],
  assessment: Assessment,
): { reliable: Chosen[]; unreliable: UnreliableStory[] } {
  const unreliable: UnreliableStory[] = []
  const reliable = chosen.filter(({ pick, token }) => {
    // A stock that could not be read is neither shown nor listed as unreliable: the feed is built again soon.
    if (assessment.unreadable.has(token.mint)) return false
    const reason = assessment.unreliable.get(token.mint)
    if (reason === undefined) return true
    unreliable.push({ id: String(pick.item.id), ticker: pick.entity.canonical_id, company: pick.entity.name, reason })
    return false
  })
  return { reliable, unreliable }
}

/** The price at the bell is read only while it is shown: during the session and just after the close. */
export async function readBells(
  deps: Pick<AfterHoursDeps, 'bellCandle'>,
  nowState: MarketState,
  asOf: Date,
  mints: Iterable<string>,
  sessionMoveMinutes: number,
): Promise<CandleReads | null> {
  const showsSession =
    nowState.open || asOf.getTime() - nowState.lastClose.getTime() < sessionMoveMinutes * MS_PER_MINUTE
  return showsSession
    ? await readCandles('after hours bell', [...mints], (mint) => deps.bellCandle(mint, nowState.lastOpen))
    : null
}

type ItemContext = {
  marketState: MarketStateOf
  nowState: MarketState
  /** The market of the items, as of now. */
  now: AfterHoursItem['market']
  series: ReadonlyMap<string, PriceSeries | null>
  bells: CandleReads | null
  snapshots: SnapshotMap
  references: Assessment['references']
  settings: Pick<GuardSettings, 'noteReferenceGapPct'>
}

/** One item per reliable story that was published while the exchange was closed and has a move since the last close. */
export function buildItems(
  reliable: readonly Chosen[],
  { marketState, nowState, now, series, bells, snapshots, references, settings }: ItemContext,
): { items: AfterHoursItem[] } & ItemCounts {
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
    const allVenues = allVenuesOf(stock.priceUsd, references.get(token.mint), settings)
    items.push(itemOf(pick, stock, atPublish, now, moves, allVenues))
  }
  return { items, outOfCalendar, openAtPublish, noMove }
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

export function parseFeed(items: readonly AfterHoursItem[], unreliable: UnreliableStory[], asOf: Date): AfterHoursFeed {
  const parsed = afterHoursFeedSchema.safeParse({ items: newestFirst(items), unreliable, asOf: asOf.toISOString() })
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new UpstreamError('after-hours', `feed failed validation: ${fields}`)
  }
  return parsed.data
}

export function logFeed(c: FeedCounts): void {
  console.log(
    `after hours: ${c.news} news read, ${c.picks + c.noToken} about US companies, ${c.picks} with a token, ` +
      `${c.items} in the feed; left out: ${c.notUs} non-US, ` +
      `${c.noToken} no token, ${c.outOfCalendar} outside the calendar, ${c.openAtPublish} published while the market was open, ` +
      `${c.noMove} with no move since the close, ${c.roundups} roundups, ${c.passing} passing mentions, ` +
      `${c.unreliable} stories of ${c.unreliableStocks} stocks with no reliable price; ${c.unreadable} stocks not read, reference prices ` +
      `${c.referenceFailed ? 'not read' : 'read'}; ${c.failed} candle reads failed`,
  )
}
