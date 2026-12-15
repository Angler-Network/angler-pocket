import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

import type { OhlcvCandle } from '@angler-pocket/shared'

import { adjustCandles } from '../../src/coingecko/market/scaled-prices'
import type { CoingeckoClient, OhlcvQuery } from '../../src/coingecko/client'
import { candleFromRow, ohlcvRowSchema, type OhlcvRow } from '../../src/coingecko/schemas'
import type { ScaledUiAmount } from '../../src/solana/scaled-ui'
import { sleep } from '../record/retry'
import { MS_PER_SECOND } from '../../src/core/time'

const SECONDS_PER_DAY = 86_400
// The largest page that the pool OHLCV endpoint sends.
const PAGE_LIMIT = 1000

type Granularity = { name: string; unit: OhlcvQuery['unit']; aggregate: number; stepSeconds: number }
export const HOURLY: Granularity = { name: 'hourly', unit: 'hour', aggregate: 1, stepSeconds: 3600 }
export const QUARTER_HOUR: Granularity = { name: '15 minute', unit: 'minute', aggregate: 15, stepSeconds: 900 }

type Cached = { fetchedAt: string; candles: OhlcvRow[] }

/**
 * The candles of one pool from `fromSeconds` to now, newest page first, `before_timestamp` moving back by one page.
 * A page that does not move back, or that is empty, ends the read: a young pool has no older candles.
 */
export async function readHistory(
  client: Pick<CoingeckoClient, 'poolOhlcv'>,
  pool: string,
  mint: string,
  granularity: Granularity,
  fromSeconds: number,
  nowSeconds: number,
  pauseMs: number,
): Promise<OhlcvCandle[]> {
  const byTime = new Map<number, OhlcvCandle>()
  let before = nowSeconds + granularity.stepSeconds
  const maxPages = Math.ceil((nowSeconds - fromSeconds) / granularity.stepSeconds / PAGE_LIMIT) + 2
  for (let page = 0; page < maxPages; page++) {
    const candles = await client.poolOhlcv({ pool, mint, ...granularity, limit: PAGE_LIMIT, beforeTimestamp: before })
    const oldest = candles[0]?.time
    for (const candle of candles) byTime.set(candle.time, candle)
    if (oldest === undefined || oldest <= fromSeconds || oldest >= before) break
    before = oldest
    await sleep(pauseMs)
  }
  return [...byTime.values()].sort((a, b) => a.time - b.time)
}

/** The history of a pool for a day, kept on disk: a run that stops can start again without the calls it has made. */
export async function cachedHistory(
  dir: string,
  key: string,
  maxAgeMs: number,
  read: () => Promise<OhlcvCandle[]>,
): Promise<{ candles: OhlcvCandle[]; fromCache: boolean }> {
  const path = `${dir}/${key}.json`
  if (existsSync(path)) {
    const cached = JSON.parse(readFileSync(path, 'utf8')) as Cached
    if (Date.now() - Date.parse(cached.fetchedAt) < maxAgeMs) {
      return { candles: cached.candles.map((row) => candleFromRow(ohlcvRowSchema.parse(row))), fromCache: true }
    }
  }
  const candles = await read()
  mkdirSync(dir, { recursive: true })
  const rows: OhlcvRow[] = candles.map((c) => [c.time, c.open, c.high, c.low, c.close, c.volume])
  writeFileSync(path, JSON.stringify({ fetchedAt: new Date().toISOString(), candles: rows } satisfies Cached))
  return { candles, fromCache: false }
}

/** Each candle per UI token: divided by the multiplier of its own time, as the app does. */
export function perUiToken(
  candles: readonly OhlcvCandle[],
  scaled: ScaledUiAmount | null,
  granularity: Granularity,
  nowMs: number,
): OhlcvCandle[] {
  return adjustCandles(candles, scaled, granularity.stepSeconds, nowMs)
}

export const secondsAgo = (days: number, nowMs: number) => Math.floor(nowMs / MS_PER_SECOND) - days * SECONDS_PER_DAY
