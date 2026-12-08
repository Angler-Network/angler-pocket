import type { OhlcvCandle } from '@angler-pocket/shared'

import { UpstreamError } from '../upstream'
import { multiplierAt, type ScaledUiAmount } from '../solana/scaled-ui'

const MS_PER_SECOND = 1000
const MS_PER_DAY = 86_400_000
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

/** Each candle is divided by the multiplier at its own start. */
export function adjustCandles(candles: readonly OhlcvCandle[], scaled: ScaledUiAmount | null): OhlcvCandle[] {
  if (scaled === null) return [...candles]
  return candles.map((candle) => {
    const multiplier = multiplierOf(scaled, candle.time * MS_PER_SECOND)
    return {
      ...candle,
      open: candle.open / multiplier,
      high: candle.high / multiplier,
      low: candle.low / multiplier,
      close: candle.close / multiplier,
    }
  })
}

/** The 24 hour change of Coingecko is of raw prices; a multiplier step inside the day is not a move of the stock. */
export function adjustChange24h(changePct: number, scaled: ScaledUiAmount | null, nowMs: number): number {
  const stepFactor = multiplierOf(scaled, nowMs - MS_PER_DAY) / multiplierOf(scaled, nowMs)
  if (stepFactor === 1) return changePct
  return ((1 + changePct / PERCENT) * stepFactor - 1) * PERCENT
}
