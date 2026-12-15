import { earningsEventsSchema, type EarningsEvent, type EarningsEvents, type OhlcvCandle } from '@angler-pocket/shared'

import { readCandles } from '../coingecko/read-candles'
import { priceFromCandles } from '../coingecko/market/price-history'
import { TOKENIZED_STOCK_EXCHANGE } from '../market/exchange'
import { MarketCalendarRangeError, type MarketState } from '../market/state'
import { computeReaction } from '../news/story/reaction'
import type { EarningsFiling, SecCompany } from '../sec/client'
import { SecBusyError } from '../sec/client'
import type { TickerMapRow } from '../ticker-map/build'
import { mostLiquid, tokenOf } from '../ticker-map/choose'
import { tickerKey } from '../ticker-map/rules'
import { createStockGuard, type GuardSettings } from '../stock-guard/guard'
import { UpstreamError } from '../core/upstream'
import type { EarningsDeps } from './deps'

const MS_PER_SECOND = 1000
const DEFAULT_STEP_SECONDS = 3600

type MarketStateOf = (exchange: typeof TOKENIZED_STOCK_EXCHANGE, at: Date) => MarketState

type Release = {
  ticker: string
  company: SecCompany
  filing: EarningsFiling
  /** The closed period that the release started in. */
  period: MarketState
  tokens: readonly TickerMapRow[]
}

function stepOf(candles: readonly OhlcvCandle[]): number {
  const [first, second] = candles
  return first && second ? second.time - first.time : DEFAULT_STEP_SECONDS
}

/** The price at the release: the open of the candle that holds it, so the move starts from the price before the next trade. */
export function priceAtRelease(candles: readonly OhlcvCandle[] | null, at: Date): number | null {
  if (!candles?.length) return null
  return priceFromCandles(candles, Math.floor(at.getTime() / MS_PER_SECOND), stepOf(candles))
}

/** The price now: the close of the latest candle once the time has reached it, else the open of the candle that holds it. */
export function priceAtNow(candles: readonly OhlcvCandle[] | null, at: Date): number | null {
  const last = candles?.at(-1)
  if (!candles || !last) return null
  const seconds = Math.floor(at.getTime() / MS_PER_SECOND)
  return seconds >= last.time ? last.close : priceFromCandles(candles, seconds, stepOf(candles))
}

/**
 * The earnings release that is under way at `asOf`: an 8-K with item 2.02 that the SEC accepted while the exchange was
 * closed, and whose closed period has not ended. The newest one wins. A filing from before the first session of the
 * calendar is too old to be under way; a calendar that ends before `asOf` is an error of ours and passes on.
 */
function activeRelease(filings: readonly EarningsFiling[], asOf: Date, marketState: MarketStateOf) {
  for (const filing of filings) {
    const acceptedAt = new Date(filing.acceptedAt)
    if (acceptedAt > asOf) continue
    let period: MarketState
    try {
      period = marketState(TOKENIZED_STOCK_EXCHANGE, acceptedAt)
    } catch (error) {
      if (error instanceof MarketCalendarRangeError && error.side === 'before') return null
      throw error
    }
    if (period.open) continue
    return asOf < period.nextOpen ? { filing, period } : null
  }
  return null
}

/**
 * Earnings events for the tickers of a user: a company that reported while the exchange is closed, with the move of
 * its tokenized stock on Solana since the release, until the next open.
 */
export function createEarningsService(
  maxTickers: number,
  deps: EarningsDeps,
  marketState: MarketStateOf,
  guardSettings: GuardSettings,
) {
  const guard = createStockGuard(deps, guardSettings)

  /** Only a ticker that has a token on Solana costs a request to the SEC. */
  async function releaseOf(ticker: string, asOf: Date): Promise<Release | null> {
    const tokens = await deps.tokens(ticker)
    if (tokens.length === 0) return null
    const company = await deps.company(ticker)
    if (company === null) return null
    const found = activeRelease(await deps.earningsFilings(company.cik), asOf, marketState)
    return found === null ? null : { ticker, company, ...found, tokens }
  }

  /** The releases under way. A ticker whose SEC read failed is named, not dropped; a busy SEC client fails the call. */
  async function releasesOf(tickers: readonly string[], asOf: Date) {
    const settled = await Promise.allSettled(tickers.map((ticker) => releaseOf(ticker, asOf)))
    const releases: Release[] = []
    const unavailable: string[] = []
    settled.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        if (result.value) releases.push(result.value)
      } else if (result.reason instanceof UpstreamError) {
        unavailable.push(tickers[i] ?? '')
        console.warn(`earnings: ${tickers[i]} was skipped: ${result.reason.message}`)
      } else {
        throw result.reason instanceof SecBusyError || result.reason instanceof MarketCalendarRangeError
          ? result.reason
          : new Error('earnings: an unexpected error', { cause: result.reason })
      }
    })
    return { releases, unavailable }
  }

  async function eventsOf(releases: readonly Release[], asOf: Date): Promise<EarningsEvent[]> {
    const snapshots = await deps.snapshots([...new Set(releases.flatMap((r) => r.tokens.map((t) => t.mint)))])
    const picked = releases.flatMap((release) => {
      const token = mostLiquid(release.tokens, snapshots)
      return token === undefined ? [] : [{ release, token }]
    })
    // A stock with no reliable price has no event: its move since the release would come from a wrong price. A read
    // that failed is no verdict either, and the events wait for the next read: a missing event is safe, a wrong one is not.
    const assessment = await guard.assess(picked.map(({ token }) => token.mint))
    const chosen = assessment.referenceFailed
      ? []
      : picked.filter(({ token }) => !assessment.unreliable.has(token.mint) && !assessment.unreadable.has(token.mint))
    const since = new Map(chosen.map(({ release, token }) => [token.mint, new Date(release.filing.acceptedAt)]))
    const { candles } = await readCandles('earnings', [...since.keys()], (mint) =>
      deps.candles(mint, since.get(mint) ?? asOf),
    )

    return chosen.map(({ release, token }) => {
      const prices = candles.get(token.mint) ?? null
      const atRelease = priceAtRelease(prices, new Date(release.filing.acceptedAt))
      const reaction = computeReaction(token.mint, atRelease, priceAtNow(prices, asOf))
      return {
        ticker: release.ticker,
        company: release.company.title,
        releasedAt: release.filing.acceptedAt,
        endsAt: release.period.nextOpen.toISOString(),
        filingUrl: release.filing.url,
        token: tokenOf(token, snapshots.get(token.mint)),
        priceAtReleaseUsd: atRelease !== null && atRelease > 0 ? atRelease : null,
        moveSinceReleasePct: reaction?.changePct ?? null,
      }
    })
  }

  return {
    async events(tickers: readonly string[]): Promise<EarningsEvents> {
      if (tickers.length > maxTickers) throw new RangeError(`at most ${maxTickers} tickers`)
      const asOf = deps.now()
      const distinct = [...new Map(tickers.map((ticker) => [tickerKey(ticker), ticker])).values()]

      const { releases, unavailable } = await releasesOf(distinct, asOf)
      const events = (await eventsOf(releases, asOf)).sort((a, b) => b.releasedAt.localeCompare(a.releasedAt))

      const parsed = earningsEventsSchema.safeParse({ events, unavailable, asOf: asOf.toISOString() })
      if (!parsed.success) {
        const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
        throw new UpstreamError('earnings', `events failed validation: ${fields}`)
      }
      // Every ticker that needed the SEC failed: the SEC is down, and the answer would only look like "no release".
      if (unavailable.length > 0 && unavailable.length === distinct.length) {
        throw new UpstreamError('sec', 'the SEC could not be read for any ticker')
      }
      console.log(`earnings: ${distinct.length} tickers, ${events.length} events, ${unavailable.length} unavailable`)
      return parsed.data
    },
  }
}

export type EarningsService = ReturnType<typeof createEarningsService>
