import type { OhlcvCandle } from '@angler-pocket/shared'

import type { AfterHoursDeps } from '../../../src/after-hours/deps'
import type { OhlcvRow } from '../../../src/coingecko/schemas'
import type { TokenSnapshot } from '../../../src/core/token-types'
import type { TickerMapRow } from '../../../src/ticker-map/build'

type MarketReads<Args extends unknown[]> = Pick<AfterHoursDeps, 'tokens' | 'snapshots'> & {
  candles(mint: string, ...args: Args): Promise<OhlcvCandle[] | null>
}

/** Passes the token reads to the live dependencies and keeps the answers, for the fixture that the demo replays. */
export function recordMarketReads<Args extends unknown[]>(live: MarketReads<Args>) {
  const tokens = new Map<string, TickerMapRow>()
  const snapshots = new Map<string, TokenSnapshot>()
  const candles = new Map<string, OhlcvCandle[]>()

  const deps: MarketReads<Args> = {
    async tokens(ticker) {
      const rows = await live.tokens(ticker)
      for (const row of rows) tokens.set(row.mint, row)
      return rows
    },
    async snapshots(mints) {
      const found = await live.snapshots(mints)
      for (const [mint, snapshot] of found) if (snapshot) snapshots.set(mint, snapshot)
      return found
    },
    async candles(mint, ...args) {
      const found = await live.candles(mint, ...args)
      if (found?.length) candles.set(mint, found)
      return found
    },
  }

  return {
    deps,
    recorded: () => ({
      tokens: [...tokens.values()],
      snapshots: [...snapshots.values()],
      candles: Object.fromEntries(
        [...candles].map(([mint, rows]) => [
          mint,
          rows.map((c): OhlcvRow => [c.time, c.open, c.high, c.low, c.close, c.volume]),
        ]),
      ),
    }),
  }
}
