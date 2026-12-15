import type { OhlcvCandle } from '@angler-pocket/shared'

import { TtlCache } from '../../core/cache'
import type { MintMultipliers } from '../../solana/mint-multipliers'
import { UpstreamError } from '../../core/upstream'
import type { CoingeckoClient } from '../client'
import { adjustCandles } from './scaled-prices'
import { MS_PER_SECOND } from '../../core/time'

export const MINUTE_SECONDS = 60
// The newest candle can still be open, so the one before it is read as well.
const LATEST_READ = 2

export type MinuteCloses = {
  /** The last completed minute with a trade before the instant (the pool leaves out the minutes after it that have none). */
  before: OhlcvCandle
  /** The latest completed minute. */
  latest: OhlcvCandle
}

/**
 * The close of the last completed minute before an instant and the close of the latest completed minute, both from the
 * one top pool that is chosen at the start and both per UI token: each candle is divided once, by the multiplier in force
 * in its own minute, so a split between the two minutes is not a move. A minute without a trade closes at the price of
 * the one before, and Coingecko leaves such minutes out at the edge of a read, so the newest candle that starts at or
 * before the minute before the instant is the last price before it. Null when the token has no pool or the pool has no
 * such candle, or none that is completed yet. Throws when a read fails or the multiplier of the mint is unknown: the two
 * prices are then not comparable.
 */
export function createMinuteCloses(deps: {
  client: Pick<CoingeckoClient, 'poolOhlcv'>
  multipliers: MintMultipliers
  topPool: (mint: string) => Promise<string | null>
  ttlMs: number
  now: () => number
}) {
  const { client, multipliers, topPool, now } = deps
  const cache = new TtlCache<MinuteCloses | null>(deps.ttlMs, now)

  async function read(mint: string, minuteStart: number): Promise<MinuteCloses | null> {
    const pool = await topPool(mint)
    if (pool === null) return null
    const query = { pool, mint, unit: 'minute', aggregate: 1 } as const
    const [before, latest, scaledByMint] = await Promise.all([
      client.poolOhlcv({ ...query, limit: 1, beforeTimestamp: minuteStart }),
      client.poolOhlcv({ ...query, limit: LATEST_READ }),
      multipliers.read([mint]),
    ])
    const scaled = scaledByMint.get(mint)
    if (scaled === undefined) throw new UpstreamError('solana-rpc', 'the multiplier of the mint is unknown')
    const nowMs = now()
    const first = before.filter((candle) => candle.time <= minuteStart).at(-1)
    const completed = latest.filter((candle) => (candle.time + MINUTE_SECONDS) * MS_PER_SECOND <= nowMs).at(-1)
    if (first === undefined || completed === undefined) return null
    const [adjustedBefore, adjustedLatest] = [first, completed].map(
      (candle) => adjustCandles([candle], scaled, MINUTE_SECONDS, nowMs)[0],
    )
    return adjustedBefore && adjustedLatest ? { before: adjustedBefore, latest: adjustedLatest } : null
  }

  return (mint: string, at: Date): Promise<MinuteCloses | null> => {
    const minuteStart = Math.floor(at.getTime() / MS_PER_SECOND / MINUTE_SECONDS) * MINUTE_SECONDS - MINUTE_SECONDS
    return cache.load(`${mint}:${minuteStart}`, () => read(mint, minuteStart))
  }
}
