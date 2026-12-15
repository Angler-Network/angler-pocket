import type { OhlcvCandle } from '@angler-pocket/shared'

import { UpstreamError } from '../../core/upstream'
import { multiplierAt, type ScaledUiAmount } from '../../solana/scaled-ui'
import { MS_PER_DAY, MS_PER_SECOND } from '../../core/time'

const PERCENT = 100

/**
 * The onchain price of a Token-2022 stock is per raw unit; the UI amount is `raw x multiplier`, so one UI token costs
 * `raw price / multiplier`. The multiplier is the one in force at the instant of the price: a split or a dividend step
 * inside a window must not show as a move.
 */
export function multiplierOf(scaled: ScaledUiAmount | null, atMs: number): number {
  const multiplier = Number(multiplierAt(scaled, atMs))
  if (!(multiplier > 0)) throw new UpstreamError('solana-rpc', 'solana-rpc sent a multiplier that is not positive')
  return multiplier
}

export function adjustPrice(rawPriceUsd: number, scaled: ScaledUiAmount | null, atMs: number): number {
  return rawPriceUsd / multiplierOf(scaled, atMs)
}

/**
 * Each candle is divided by the multiplier at its start (the open) and at its end (the close), the end being the last
 * instant of the candle, or `nowMs` for the candle that is still open. A step inside the candle then moves the close
 * and not only the next candle. The account does not say at which price in the candle the step came, so the high is the
 * lower of the two divisions and the low is the higher one, and both keep the open and the close inside the range: the
 * range never claims a price that the other multiplier would have made 8 times too high.
 */
export function adjustCandles(
  candles: readonly OhlcvCandle[],
  scaled: ScaledUiAmount | null,
  stepSeconds: number,
  nowMs: number,
): OhlcvCandle[] {
  if (scaled === null) return [...candles]
  return candles.map((candle) => {
    const startMs = candle.time * MS_PER_SECOND
    const endMs = Math.max(startMs, Math.min(startMs + stepSeconds * MS_PER_SECOND - 1, nowMs))
    const atStart = multiplierOf(scaled, startMs)
    const atEnd = multiplierOf(scaled, endMs)
    const open = candle.open / atStart
    const close = candle.close / atEnd
    if (atStart === atEnd) return { ...candle, open, high: candle.high / atStart, low: candle.low / atStart, close }
    return {
      ...candle,
      open,
      close,
      high: Math.max(open, close, Math.min(candle.high / atStart, candle.high / atEnd)),
      low: Math.min(open, close, Math.max(candle.low / atStart, candle.low / atEnd)),
    }
  })
}

/** The 24 hour change of Coingecko is of raw prices; a multiplier step inside the day is not a move of the stock. */
export function adjustChange24h(changePct: number, scaled: ScaledUiAmount | null, nowMs: number): number {
  const stepFactor = multiplierOf(scaled, nowMs - MS_PER_DAY) / multiplierOf(scaled, nowMs)
  if (stepFactor === 1) return changePct
  return ((1 + changePct / PERCENT) * stepFactor - 1) * PERCENT
}
