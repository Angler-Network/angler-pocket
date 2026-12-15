import type { AfterHoursFeed } from '@angler-pocket/shared'

import { readCandles } from '../coingecko/read-candles'
import { TtlCache } from '../core/cache'
import type { Config } from '../core/config'
import { TOKENIZED_STOCK_EXCHANGE } from '../market/exchange'
import type { MarketState } from '../market/state'
import { hourlySeries } from '../news/coingecko-market'
import { createStockGuard } from '../stock-guard/guard'
import type { AfterHoursDeps } from './deps'
import {
  buildItems,
  chooseTokens,
  logFeed,
  mintsOf,
  parseFeed,
  readBells,
  splitReliable,
  type MarketStateOf,
} from './feed-steps'
import { pickCompanies } from './pick'
import { MS_PER_HOUR, MS_PER_SECOND } from '../core/time'

const CACHE_KEY = 'after-hours'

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

    const snapshots = await deps.snapshots(mintsOf(picks))
    const chosen = chooseTokens(picks, snapshots)
    const assessment = await guard.assess(chosen.map(({ token }) => token.mint))
    const { reliable, unreliable } = splitReliable(chosen, assessment)
    const read = await readCandles('after hours', [...new Set(reliable.map(({ token }) => token.mint))], (mint) =>
      deps.candles(mint),
    )
    // A calendar that does not reach asOf is an operator error for the whole feed, not for one item.
    const nowState = marketState(TOKENIZED_STOCK_EXCHANGE, asOf)
    const bells = await readBells(deps, nowState, asOf, read.candles.keys(), sessionMoveMinutes)
    const failed = read.failed + (bells?.failed ?? 0)
    const series = new Map([...read.candles].map(([mint, candles]) => [mint, hourlySeries(candles)]))

    const built = buildItems(reliable, {
      marketState,
      nowState,
      now: marketOf(nowState),
      series,
      bells,
      snapshots,
      references: assessment.references,
      settings: config.afterHours,
    })
    const feed = parseFeed(built.items, unreliable, asOf)
    logFeed({
      ...built,
      news: news.length,
      picks: picks.length,
      noToken,
      notUs,
      roundups,
      passing,
      items: built.items.length,
      unreliable: unreliable.length,
      unreliableStocks: assessment.unreliable.size,
      unreadable: assessment.unreadable.size,
      referenceFailed: assessment.referenceFailed,
      failed,
    })
    return { feed, degraded: failed > 0 || assessment.unreadable.size > 0 || assessment.referenceFailed }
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

export type AfterHoursService = ReturnType<typeof createAfterHoursService>
