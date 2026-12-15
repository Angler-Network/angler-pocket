import type { OhlcvCandle } from '@angler-pocket/shared'

import { priceFromCandles } from '../../src/coingecko/market/price-history'
import { bellPrice } from '../../src/gap/bell'
import { MS_PER_HOUR, MS_PER_SECOND } from '../../src/core/time'

const HOUR_SECONDS = 3600
const QUARTER_HOUR_SECONDS = 900
const PERCENT = 100

/** One look at a gap: how far the price had moved since the close `hoursToOpen` before the open, and where it opened. */
export type GapSample = {
  /** The open that the sample is of, in ms: the sample belongs to this session. */
  openAtMs: number
  /** Whole hours before the open. */
  hoursToOpen: number
  /** The move since the close at that time, in percent. */
  movePct: number
  /** The move from the close to the bell, in percent: what the estimate is for. */
  gapPct: number
  /** The stock the sample is of: the range of an estimate is scaled to how much the line misses on that stock. */
  ticker?: string
}

type GapSession = { closeAt: Date; openAt: Date }

/** The gaps between sessions: from the close of each to the open of the next. */
export function gapsBetween(sessions: readonly { open: number; close: number }[]): GapSession[] {
  return sessions.slice(1).flatMap((next, index) => {
    const previous = sessions[index]
    return previous === undefined ? [] : [{ closeAt: new Date(previous.close), openAt: new Date(next.open) }]
  })
}

/** The hourly candles, and the 15 minute candles by their start (s). */
export type Series = { hourly: readonly OhlcvCandle[]; quarterHour: ReadonlyMap<number, OhlcvCandle> }

export function indexQuarterHour(candles: readonly OhlcvCandle[]): ReadonlyMap<number, OhlcvCandle> {
  return new Map(candles.map((candle) => [candle.time, candle]))
}

/**
 * The samples of one gap, one for each whole hour before the open while the exchange is still closed. The close price is
 * the one the board uses (the hourly candle at the close), the price at a time is the open of the 15 minute candle that
 * starts then, the bell price is the open of the 15 minute candle at the bell. An hour with no price, and a gap with no
 * close price or no bell price, give no sample. A move larger than `maxAbsMovePct` is a multiplier step or a bad candle.
 */
export function gapSamples(session: GapSession, series: Series, maxAbsMovePct: number): GapSample[] {
  const measured = measureGap(session, series)
  if (measured === null || Math.abs(measured.gapPct) > maxAbsMovePct) return []
  const { closePrice, gapPct } = measured

  const samples: GapSample[] = []
  for (let hours = 1; session.openAt.getTime() - hours * MS_PER_HOUR > session.closeAt.getTime(); hours++) {
    const at = (session.openAt.getTime() - hours * MS_PER_HOUR) / MS_PER_SECOND
    const price = priceAt(series.quarterHour, at)
    if (price === null) continue
    const movePct = (price / closePrice - 1) * PERCENT
    if (Math.abs(movePct) <= maxAbsMovePct) {
      samples.push({ openAtMs: session.openAt.getTime(), hoursToOpen: hours, movePct, gapPct })
    }
  }
  return samples
}

/** The close price, and the gap from it to the bell in percent; null when the pool has no close price or no bell candle. */
export function measureGap(session: GapSession, series: Series): { closePrice: number; gapPct: number } | null {
  const closePrice = priceFromCandles(series.hourly, session.closeAt.getTime() / MS_PER_SECOND, HOUR_SECONDS)
  const openPrice = bellPrice(series.quarterHour, session.openAt)
  if (closePrice === null || openPrice === null || closePrice <= 0) return null
  return { closePrice, gapPct: (openPrice / closePrice - 1) * PERCENT }
}

/** The price at an instant, only when a candle covers it: a gap in the candles is not filled with an old price. */
function priceAt(quarterHour: ReadonlyMap<number, OhlcvCandle>, atSeconds: number): number | null {
  const start = Math.floor(atSeconds / QUARTER_HOUR_SECONDS) * QUARTER_HOUR_SECONDS
  return quarterHour.get(start)?.open ?? null
}
