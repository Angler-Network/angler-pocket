import type { AfterHoursFeed, MarketState, Portfolio } from '@angler-pocket/shared'
import { z } from 'zod'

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
})
export type PortfolioView = z.infer<typeof portfolioViewSchema>

const marketSchema = z.object({
  exchange: z.string(),
  isOpen: z.boolean(),
  lastCloseAt: z.string(),
  nextOpenAt: z.string(),
})

const afterHoursRowSchema = z.object({
  /** The Angler news id, for the link into the app. */
  id: z.string(),
  ticker: z.string(),
  /** The move since the last close of the exchange (`closeAt`); a snapshot saved before this field has none until it refreshes. */
  moveSinceLastClosePct: z.number().nullable().default(null),
  /** The UI amount multiplier of the token (1 when none); the widget says so when it is not 1. A snapshot saved before this has 1. */
  multiplier: z.number().positive().default(1),
  /** The close the move starts from, so the widget can say "since Fri close". */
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

/** The total, the 24 h change and the holding that moved the most, among the holdings that have a price. */
export function toPortfolioView(portfolio: Portfolio): PortfolioView {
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
  }
}

/**
 * One row per stock the user follows or holds, newest story first: "market closed, what the chain says". A stock with
 * several stories shows its newest. Rows of an open market stay; their market line says so.
 */
export function toAfterHoursRows(
  feed: AfterHoursFeed,
  followed: ReadonlySet<string>,
  heldMints: ReadonlySet<string>,
  limit: number,
): AfterHoursRow[] {
  const seen = new Set<string>()
  const rows: AfterHoursRow[] = []
  const newestFirst = [...feed.items].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  for (const item of newestFirst) {
    if (!(followed.has(item.ticker) || heldMints.has(item.token.mint)) || seen.has(item.ticker)) continue
    seen.add(item.ticker)
    rows.push({
      id: item.id,
      ticker: item.ticker,
      moveSinceLastClosePct: item.moveSinceLastClosePct,
      multiplier: item.token.multiplier,
      closeAt: item.market.lastCloseAt,
      market: item.market satisfies MarketState,
    })
    if (rows.length === limit) break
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
    portfolio: input.portfolio ? toPortfolioView(input.portfolio) : (kept?.portfolio ?? null),
    heldMints,
    afterHours: input.feed
      ? toAfterHoursRows(input.feed, new Set(followed), new Set(heldMints), input.afterHoursRows)
      : (kept?.afterHours ?? []),
  }
}
