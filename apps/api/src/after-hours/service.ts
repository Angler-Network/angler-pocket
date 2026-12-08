import type { AfterHoursFeed, AfterHoursItem, TokenizedStock } from '@angler-pocket/shared'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import { TOKENIZED_STOCK_EXCHANGE } from '../market/exchange'
import { MarketCalendarRangeError, type MarketState } from '../market/state'
import { hourlySeries } from '../news/coingecko-market'
import type { PriceSeries } from '../news/market'
import { computeReaction } from '../news/reaction'
import type { SnapshotMap, TokenSnapshot } from '../portfolio/types'
import type { TickerMapRow } from '../ticker-map/build'
import type { AfterHoursDeps } from './deps'
import { pickCompanies, type CompanyPick } from './pick'

const MS_PER_HOUR = 3_600_000
const MS_PER_SECOND = 1000
const CACHE_KEY = 'after-hours'

type MarketStateOf = (exchange: typeof TOKENIZED_STOCK_EXCHANGE, at: Date) => MarketState

/** The token of a ticker with the deepest pool; with no known pool depth, the first one. */
function mostLiquid(tokens: readonly TickerMapRow[], snapshots: SnapshotMap): TickerMapRow | undefined {
  const depth = (token: TickerMapRow) => snapshots.get(token.mint)?.reserveUsd ?? -1
  return [...tokens].sort((a, b) => depth(b) - depth(a))[0]
}

function tokenOf(row: TickerMapRow, snapshot: TokenSnapshot | null | undefined): TokenizedStock {
  const priceUsd = snapshot?.priceUsd ?? null
  const liquidityUsd = snapshot?.reserveUsd ?? null
  return {
    mint: row.mint,
    symbol: row.symbol,
    name: row.name,
    issuer: row.issuer,
    logoUrl: row.logoUrl,
    priceUsd: priceUsd !== null && priceUsd > 0 ? priceUsd : null,
    liquidityUsd: liquidityUsd !== null && liquidityUsd >= 0 ? liquidityUsd : null,
  }
}

function moveSince(mint: string, series: PriceSeries | null, at: Date): number | null {
  return series === null ? null : (computeReaction(mint, series.priceAt(at), series.priceNow)?.changePct ?? null)
}

function marketOf(state: MarketState): AfterHoursFeed['items'][number]['market'] {
  return {
    exchange: TOKENIZED_STOCK_EXCHANGE,
    isOpen: state.open,
    lastCloseAt: state.lastClose.toISOString(),
    nextOpenAt: state.nextOpen.toISOString(),
  }
}

/**
 * News about US listed companies that have a tokenized stock on Solana, from open and closed hours alike, with the
 * market state, the move of the token since the last close and since the news, and the pool liquidity.
 */
export function createAfterHoursService(config: Config, deps: AfterHoursDeps, marketState: MarketStateOf) {
  const { newsLimit, windowHours } = config.afterHours
  const cache = new TtlCache<AfterHoursFeed>(config.cacheTtlSeconds * MS_PER_SECOND)

  async function build(): Promise<AfterHoursFeed> {
    const asOf = deps.now()
    const news = await deps.news(new Date(asOf.getTime() - windowHours * MS_PER_HOUR), newsLimit)
    const { picks, notUs } = await pickCompanies(deps, news)

    const mints = [...new Set(picks.flatMap((pick) => pick.tokens.map((token) => token.mint)))]
    const snapshots = await deps.snapshots(mints)
    const chosen = picks.flatMap((pick) => {
      const token = mostLiquid(pick.tokens, snapshots)
      return token === undefined ? [] : [{ pick, token }]
    })

    const series = new Map<string, PriceSeries | null>()
    await Promise.all(
      [...new Set(chosen.map(({ token }) => token.mint))].map(async (mint) => {
        series.set(mint, hourlySeries(await deps.candles(mint)))
      }),
    )

    const now = marketOf(marketState(TOKENIZED_STOCK_EXCHANGE, asOf))
    const items: AfterHoursItem[] = []
    let outOfCalendar = 0
    for (const { pick, token } of chosen) {
      const published = new Date(pick.item.published_at)
      let atPublish: MarketState
      try {
        atPublish = marketState(TOKENIZED_STOCK_EXCHANGE, published)
      } catch (error) {
        if (!(error instanceof MarketCalendarRangeError)) throw error
        outOfCalendar += 1
        continue
      }
      const prices = series.get(token.mint) ?? null
      items.push(
        itemOf(pick, tokenOf(token, snapshots.get(token.mint)), atPublish, now, [
          moveSince(token.mint, prices, atPublish.lastClose),
          moveSince(token.mint, prices, published),
        ]),
      )
    }

    if (notUs > 0 || outOfCalendar > 0) {
      console.warn(
        `after hours: ${notUs} items about non-US companies and ${outOfCalendar} outside the calendar left out`,
      )
    }
    return { items, asOf: asOf.toISOString() }
  }

  return { feed: () => cache.load(CACHE_KEY, build) }
}

function itemOf(
  { item, entity }: CompanyPick,
  token: TokenizedStock,
  atPublish: MarketState,
  market: AfterHoursItem['market'],
  [moveSinceClosePct, moveSincePublishPct]: [number | null, number | null],
): AfterHoursItem {
  return {
    id: String(item.id),
    title: item.title,
    summary: item.summary_short ?? null,
    url: item.url ?? null,
    source: item.source_name ?? null,
    publishedAt: new Date(item.published_at).toISOString(),
    ticker: entity.canonical_id,
    company: entity.name,
    closedAtPublish: !atPublish.open,
    market,
    token,
    closeBeforePublishAt: atPublish.lastClose.toISOString(),
    moveSinceClosePct,
    moveSincePublishPct,
  }
}

export type AfterHoursService = ReturnType<typeof createAfterHoursService>
