import type { AfterHoursFeed, MarketState, Portfolio } from '@angler-pocket/shared'
import { z } from 'zod'

import { isSinceClose } from '../../../lib/since-close'
import { getPricingStatus } from '../../portfolio/util/pricing-status'

const portfolioViewSchema = z.object({
  totalValueUsd: z.number(),
  /** When the API computed the portfolio: the widget says "Updated" from this, not from when it last ran. */
  updatedAt: z.iso.datetime(),
  change24hUsd: z.number(),
  change24hPct: z.number().nullable(),
  /** False when holdings exist and none has a price, so the total is not a value; an empty wallet is worth $0.00. */
  priced: z.boolean(),
  topMover: z.object({ symbol: z.string(), change24hPct: z.number() }).nullable(),
  /** The largest holdings by value, for the rows of the widget. A snapshot saved before this has none until it refreshes. */
  holdings: z
    .array(z.object({ symbol: z.string(), valueUsd: z.number(), change24hPct: z.number().nullable() }))
    .default([]),
})
export type PortfolioView = z.infer<typeof portfolioViewSchema>

const marketSchema = z.object({
  exchange: z.string(),
  isOpen: z.boolean(),
  lastCloseAt: z.string(),
  nextOpenAt: z.string(),
  /** The close of today's session while the exchange is open: "closes in 3h". A snapshot saved before this has none. */
  nextCloseAt: z.string().optional(),
})

const afterHoursRowSchema = z.object({
  /** The Angler news id, for the link into the app. */
  id: z.string(),
  ticker: z.string(),
  /** The move since the last close of the exchange (`closeAt`); a snapshot saved before this field has none until it refreshes. */
  moveSinceLastClosePct: z.number().nullable().default(null),
  /** The move during today's session, shown while the exchange is open; null when it cannot be measured. A snapshot saved before this has none. */
  moveSessionPct: z.number().nullable().default(null),
  /** The price of one share-equivalent of the token now; a snapshot saved before this field has none until it refreshes. */
  priceUsd: z.number().nullable().default(null),
  /** False for a stock that only fills the widget (a top mover), true for one the user follows or holds. */
  followed: z.boolean().default(true),
  closeAt: z.string(),
  market: marketSchema,
})
export type AfterHoursRow = z.infer<typeof afterHoursRowSchema>

/** What the widgets draw, saved by the app and by the widget refresh. */
export const widgetSnapshotSchema = z.object({
  /** Null when no wallet is connected: the followed stocks still show. */
  wallet: z.string().nullable(),
  /** True when the wallet is the sample wallet of the app, not the user's: the widget says so. A snapshot saved before this has false. */
  sample: z.boolean().default(false),
  /** When data last loaded into the snapshot. */
  savedAt: z.iso.datetime(),
  /** The followed tickers, kept for the widget refresh when storage cannot be read. */
  followed: z.array(z.string()),
  /** True when the backend serves recorded data. */
  demo: z.boolean().nullable(),
  /** When the market states of the After Hours rows were computed. */
  asOf: z.iso.datetime().nullable(),
  portfolio: portfolioViewSchema.nullable(),
  heldMints: z.array(z.string()),
  afterHours: z.array(afterHoursRowSchema),
})
export type WidgetSnapshot = z.infer<typeof widgetSnapshotSchema>

/** The total, the 24 h change, the holding that moved the most and the largest holdings, among the holdings that have a price. */
export function toPortfolioView(portfolio: Portfolio, holdingRows: number): PortfolioView {
  const priced = portfolio.holdings.filter((holding) => holding.valueUsd !== null && holding.change24hPct !== null)
  const topMover = priced.reduce<(typeof priced)[number] | null>(
    (best, holding) =>
      best === null || Math.abs(holding.change24hPct ?? 0) > Math.abs(best.change24hPct ?? 0) ? holding : best,
    null,
  )
  return {
    totalValueUsd: portfolio.totalValueUsd,
    updatedAt: portfolio.updatedAt,
    change24hUsd: portfolio.change24hUsd,
    change24hPct: portfolio.change24hPct,
    priced: getPricingStatus(portfolio.holdings).kind !== 'none',
    topMover:
      topMover === null || topMover.change24hPct === null
        ? null
        : { symbol: topMover.symbol, change24hPct: topMover.change24hPct },
    holdings: portfolio.holdings
      .flatMap((holding) =>
        holding.valueUsd === null
          ? []
          : [{ symbol: holding.symbol, valueUsd: holding.valueUsd, change24hPct: holding.change24hPct }],
      )
      .sort((a, b) => b.valueUsd - a.valueUsd)
      .slice(0, holdingRows),
  }
}

/**
 * The rows of the After Hours widget: first one row per stock the user follows or holds, newest story first (a stock with
 * several stories shows its newest), then, while there is room, the stocks that moved the most since the close. Rows of an
 * open market stay; their market line says so. A stock the backend left out of the feed has no row.
 */
export function toAfterHoursRows(
  feed: AfterHoursFeed,
  followed: ReadonlySet<string>,
  heldMints: ReadonlySet<string>,
  limit: number,
): AfterHoursRow[] {
  const toRow = (item: AfterHoursFeed['items'][number], isFollowed: boolean): AfterHoursRow => ({
    id: item.id,
    ticker: item.ticker,
    moveSinceLastClosePct: item.moveSinceLastClosePct,
    moveSessionPct: item.moveSessionPct,
    priceUsd: item.token.priceUsd,
    followed: isFollowed,
    closeAt: item.market.lastCloseAt,
    market: item.market satisfies MarketState,
  })
  const seen = new Set<string>()
  const rows: AfterHoursRow[] = []
  const newestFirst = [...feed.items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  for (const item of newestFirst) {
    if (rows.length === limit) return rows
    if (!(followed.has(item.ticker) || heldMints.has(item.token.mint)) || seen.has(item.ticker)) continue
    seen.add(item.ticker)
    rows.push(toRow(item, true))
  }
  const biggestMoveFirst = feed.items
    .filter((item) => isSinceClose(item) && item.moveSinceLastClosePct !== null)
    .sort((a, b) => Math.abs(b.moveSinceLastClosePct ?? 0) - Math.abs(a.moveSinceLastClosePct ?? 0))
  for (const item of biggestMoveFirst) {
    if (rows.length === limit) break
    if (seen.has(item.ticker)) continue
    seen.add(item.ticker)
    rows.push(toRow(item, false))
  }
  return rows
}

type SnapshotInput = {
  wallet: string | null
  sample: boolean
  now: Date
  /** Absent when it could not be loaded; then the saved part of the same wallet stays. */
  portfolio: Portfolio | undefined
  feed: AfterHoursFeed | undefined
  /** Absent when the list could not be read; then the saved list stays. */
  followed: readonly string[] | undefined
  demo: boolean | undefined
  afterHoursRows: number
  portfolioRows: number
}

/** The next snapshot: what loaded now, and for what did not load, what was saved for the same wallet. */
export function composeSnapshot(previous: WidgetSnapshot | null, input: SnapshotInput): WidgetSnapshot {
  const kept = previous?.wallet === input.wallet ? previous : null
  const followed = input.followed ?? previous?.followed ?? []
  const heldMints = input.portfolio?.holdings.map((holding) => holding.mint) ?? kept?.heldMints ?? []
  return {
    wallet: input.wallet,
    sample: input.sample,
    // It moves only when something loaded: a snapshot of failed requests is as old as the data in it.
    savedAt: input.portfolio || input.feed ? input.now.toISOString() : (previous?.savedAt ?? input.now.toISOString()),
    followed: [...followed],
    demo: input.demo ?? previous?.demo ?? null,
    asOf: input.feed?.asOf ?? kept?.asOf ?? null,
    portfolio: input.portfolio ? toPortfolioView(input.portfolio, input.portfolioRows) : (kept?.portfolio ?? null),
    heldMints,
    afterHours: input.feed
      ? toAfterHoursRows(input.feed, new Set(followed), new Set(heldMints), input.afterHoursRows)
      : (kept?.afterHours ?? []),
  }
}
