import type { ComparisonRow, StockVersion, VersionComparison } from '@angler-pocket/shared'

import { candleSeconds } from '../../coingecko/timeframes'
import { HOURLY_TIMEFRAME } from '../../news/coingecko-market'
import type { GuardSettings } from '../../stock-guard/guard'
import { sharedWindow } from './comparison-window'
import type { AfterHoursDeps } from '../deps'
import { createStockVersions } from './stock-versions'
import { MS_PER_SECOND } from '../../core/time'

const PERCENT = 100
const HOURLY_STEP_SECONDS = candleSeconds(HOURLY_TIMEFRAME)

type ComparisonDeps = Pick<AfterHoursDeps, 'now' | 'tokens' | 'snapshots' | 'referencePrices' | 'candles'>

function rowOf(version: StockVersion, poolAddress: string, startPriceUsd: number, endPriceUsd: number): ComparisonRow {
  return {
    mint: version.token.mint,
    symbol: version.token.symbol,
    issuerName: version.issuerName,
    poolAddress,
    startPriceUsd,
    endPriceUsd,
    movePct: (endPriceUsd / startPriceUsd - 1) * PERCENT,
  }
}

const isoOf = (seconds: number) => new Date(seconds * MS_PER_SECOND).toISOString()

/**
 * How far the two deepest reliable versions of a stock moved over the same window since a headline: the same first close
 * after the headline and the same last completed close for both, from the hourly candles of their top pools. The versions
 * are the ones that the stock guard keeps, so a thin pool or a price far from the other venues is never compared. The
 * candles are per share already (each is divided by the multiplier of its own time), so no unit is converted here. The
 * company is the one of the story: the feed picked it from the entities that Angler tags as the subject.
 * Null for a ticker with no token. A comparison with a missing candle is closed, not filled in; a failed read throws.
 */
export function createVersionComparison(deps: ComparisonDeps, settings: GuardSettings) {
  const versionsOf = createStockVersions(deps, settings)
  return async (ticker: string, since: Date): Promise<VersionComparison | null> => {
    const versions = await versionsOf(ticker)
    if (versions === null) return null
    const closed = (reason: Extract<VersionComparison, { status: 'closed' }>['reason']): VersionComparison => ({
      status: 'closed',
      ticker: versions.ticker,
      reason,
    })

    const reliable = versions.versions.filter(({ token, unreliable }) => unreliable === null && token.priceUsd !== null)
    const snapshots = await deps.snapshots(reliable.map(({ token }) => token.mint))
    const pooled = reliable.flatMap((version) => {
      const poolAddress = snapshots.get(version.token.mint)?.topPoolAddress
      return poolAddress ? [{ version, poolAddress }] : []
    })
    const [first, second] = pooled
    if (first === undefined || second === undefined) return closed('fewer_than_two_versions')

    const [firstCandles, secondCandles] = await Promise.all([
      deps.candles(first.version.token.mint),
      deps.candles(second.version.token.mint),
    ])
    if (!firstCandles?.length || !secondCandles?.length) return closed('candle_missing')

    const window = sharedWindow(
      firstCandles,
      secondCandles,
      since.getTime() / MS_PER_SECOND,
      deps.now().getTime() / MS_PER_SECOND,
      HOURLY_STEP_SECONDS,
    )
    if (typeof window === 'string') return closed(window)

    const rows: [ComparisonRow, ComparisonRow] = [
      rowOf(first.version, first.poolAddress, window.startClose[0], window.endClose[0]),
      rowOf(second.version, second.poolAddress, window.startClose[1], window.endClose[1]),
    ]
    return {
      status: 'open',
      ticker: versions.ticker,
      since: since.toISOString(),
      startAt: isoOf(window.startTime + HOURLY_STEP_SECONDS),
      endAt: isoOf(window.endTime + HOURLY_STEP_SECONDS),
      rows,
      gapPp: rows[0].movePct - rows[1].movePct,
    }
  }
}
