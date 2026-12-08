import type { AfterHoursFeed, MarketState, Portfolio } from '@angler-pocket/shared'
import { z } from 'zod'

export const portfolioViewSchema = z.object({
  totalValueUsd: z.number(),
  change24hUsd: z.number(),
  change24hPct: z.number().nullable(),
  /** False when no holding has a price, so the total is not a value. */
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

export const afterHoursRowSchema = z.object({
  /** The Angler news id, for the link into the app. */
  id: z.string(),
  ticker: z.string(),
  moveSinceClosePct: z.number().nullable(),
  /** The close the move starts from, so the widget can say "since Fri close". */
  closeAt: z.string(),
  market: marketSchema,
})
export type AfterHoursRow = z.infer<typeof afterHoursRowSchema>

/** What the widgets draw, saved by the app and by the widget refresh. */
export const widgetSnapshotSchema = z.object({
  wallet: z.string(),
  savedAt: z.iso.datetime(),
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
    change24hUsd: portfolio.change24hUsd,
    change24hPct: portfolio.change24hPct,
    priced: portfolio.holdings.some((holding) => holding.valueUsd !== null),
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
      moveSinceClosePct: item.moveSinceClosePct,
      closeAt: item.closeBeforePublishAt,
      market: item.market satisfies MarketState,
    })
    if (rows.length === limit) break
  }
  return rows
}

type SnapshotInput = {
  wallet: string
  now: Date
  /** Absent when it could not be loaded; then the saved part of the same wallet stays. */
  portfolio: Portfolio | undefined
  feed: AfterHoursFeed | undefined
  followed: readonly string[]
  demo: boolean | undefined
  afterHoursRows: number
}

/** The next snapshot: what loaded now, and for what did not load, what was saved for the same wallet. */
export function composeSnapshot(previous: WidgetSnapshot | null, input: SnapshotInput): WidgetSnapshot {
  const kept = previous?.wallet === input.wallet ? previous : null
  const heldMints = input.portfolio?.holdings.map((holding) => holding.mint) ?? kept?.heldMints ?? []
  return {
    wallet: input.wallet,
    savedAt: input.now.toISOString(),
    demo: input.demo ?? previous?.demo ?? null,
    asOf: input.feed?.asOf ?? kept?.asOf ?? null,
    portfolio: input.portfolio ? toPortfolioView(input.portfolio) : (kept?.portfolio ?? null),
    heldMints,
    afterHours: input.feed
      ? toAfterHoursRows(input.feed, new Set(input.followed), new Set(heldMints), input.afterHoursRows)
      : (kept?.afterHours ?? []),
  }
}
