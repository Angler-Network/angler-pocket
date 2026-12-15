import type { OhlcvCandle } from '@angler-pocket/shared'

import type { Market } from '../../../src/coingecko/market/market'
import { candleFromRow } from '../../../src/coingecko/schemas'
import type { Config } from '../../../src/core/config'
import { createLiveEarningsDeps } from '../../../src/wiring/earnings'
import type { EarningsFixture } from '../../../src/demo/earnings'
import type { EarningsDeps } from '../../../src/earnings/deps'
import { createEarningsService, priceAtNow } from '../../../src/earnings/service'
import { loadMarketState, type MarketState } from '../../../src/market/state'
import type { EarningsFiling, SecCompany } from '../../../src/sec/client'
import { createLiveSources } from '../../../src/wiring/live-sources'
import type { Fetch } from '../../../src/core/upstream'
import { RECORDER } from '../config'
import { pickEarningsMoment } from '../picks/earnings-pick'
import { recordMarketReads } from './market-reads'
import { MS_PER_DAY } from '../../../src/core/time'

type EarningsRecording = {
  fixture: EarningsFixture
  events: number
  /** The tokens that the events show: each needs a chart. */
  mints: string[]
}

type Found = { ticker: string; filing: EarningsFiling; period: MarketState }

/**
 * Looks at every ticker of the ticker map for earnings releases of the last days that the SEC accepted while the market
 * was closed. It records the events that are under way at the time of the recording (released since the last close, with
 * a price and a move), and only when no company reported since the close the newest release of the last days, replayed an
 * hour after it (`pickEarningsMoment`): what the earnings events read, as the fixture that the demo replays. The prices of
 * the snapshots are the prices at that time.
 */
export async function recordEarnings(config: Config, market: Market, fetchImpl: Fetch): Promise<EarningsRecording> {
  const sources = createLiveSources(config, fetchImpl)
  const live = createLiveEarningsDeps(market, sources)
  const marketState = loadMarketState()
  const now = Date.now()

  const found: Found[] = []
  for (const rows of (await sources.tickerMap.get()).byTicker.values()) {
    const ticker = rows[0]?.ticker
    const company = ticker === undefined ? null : await live.company(ticker)
    if (ticker === undefined || company === null) continue
    for (const filing of await live.earningsFilings(company.cik)) {
      const acceptedAt = Date.parse(filing.acceptedAt)
      if (acceptedAt < now - RECORDER.earningsLookbackDays * MS_PER_DAY || acceptedAt > now) continue
      const period = marketState('XNYS', new Date(acceptedAt))
      if (!period.open) found.push({ ticker, filing, period })
    }
  }
  found.sort((a, b) => b.filing.acceptedAt.localeCompare(a.filing.acceptedAt))

  const moveAt = async ({ ticker }: Found, asOf: Date): Promise<number | null> => {
    const result = await createEarningsService(1, { ...live, now: () => asOf }, marketState, config.afterHours).events([
      ticker,
    ])
    return result.events[0]?.moveSinceReleasePct ?? null
  }
  const {
    asOf,
    events: picked,
    underWay,
  } = await pickEarningsMoment(
    found.map((candidate) => ({
      ...candidate,
      acceptedAt: Date.parse(candidate.filing.acceptedAt),
      nextOpen: candidate.period.nextOpen.getTime(),
    })),
    now,
    RECORDER.earningsDemoOffsetMs,
    moveAt,
  )
  if (!underWay) {
    console.warn(
      `no earnings release is under way now: the demo replays the release of ${picked[0]?.ticker ?? '?'} at ${asOf.toISOString()}`,
    )
  }
  const tickers = picked.slice(0, RECORDER.earningsMaxEvents).map(({ ticker }) => ticker)

  const companies = new Map<string, SecCompany & { ticker: string }>()
  const filings: Record<string, EarningsFiling[]> = {}
  const reads = recordMarketReads(live)
  const deps: EarningsDeps = {
    ...reads.deps,
    referencePrices: live.referencePrices,
    now: () => asOf,
    async company(ticker) {
      const company = await live.company(ticker)
      if (company) companies.set(company.cik, { ...company, ticker })
      return company
    },
    async earningsFilings(cik) {
      filings[cik] = await live.earningsFilings(cik)
      return filings[cik]
    },
  }
  const { events } = await createEarningsService(tickers.length, deps, marketState, config.afterHours).events(tickers)
  if (events.length === 0) throw new Error('the live earnings events are empty, so there is nothing to record')

  const recorded = reads.recorded()
  const priceAt = (mint: string): number | null => {
    const rows = recorded.candles[mint]
    const candles: OhlcvCandle[] | null = rows?.map((row) => candleFromRow(row)) ?? null
    return priceAtNow(candles, asOf)
  }
  return {
    events: events.length,
    mints: [...new Set(events.map((event) => event.token.mint))],
    fixture: {
      asOf: asOf.toISOString(),
      companies: [...companies.values()].map(({ ticker, cik, title }) => ({ ticker, cik, title })),
      filings: Object.fromEntries(Object.entries(filings).filter(([cik]) => companies.has(cik))),
      ...recorded,
      // The snapshot is of today; the events are of `asOf`, so the price is the one of the candles then (already per UI
      // token). The raw price is that price times the multiplier the snapshot shows, so the two stay consistent.
      snapshots: recorded.snapshots.map((snapshot) => {
        const priceUsd = priceAt(snapshot.mint)
        return {
          ...snapshot,
          priceUsd,
          rawPriceUsd: priceUsd === null ? null : priceUsd * snapshot.multiplier,
          change24hPct: null,
        }
      }),
    },
  }
}
