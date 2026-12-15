import { readFileSync } from 'node:fs'

import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from '../after-hours/demo'
import { fixturesDir } from '../demo/schema'
import type { LiveSources } from '../live-sources'
import type { TickerMap } from '../ticker-map/build'

export type StockMints = {
  /** True when the mint is a tokenized stock the app lists. */
  has(mint: string): Promise<boolean>
}

/** Every mint of the map, found again only when the map is rebuilt. */
function mintsOf(map: TickerMap): ReadonlySet<string> {
  return new Set([...map.byTicker.values()].flatMap((rows) => rows.map((row) => row.mint)))
}

/** The mints of a ticker map. The service rebuilds the map every few minutes; the set of mints follows it. */
export function stockMintsOf(tickerMap: { get(): Promise<TickerMap> }): StockMints {
  const known = new WeakMap<TickerMap, ReadonlySet<string>>()
  return {
    async has(mint) {
      const map = await tickerMap.get()
      let mints = known.get(map)
      if (mints === undefined) {
        mints = mintsOf(map)
        known.set(map, mints)
      }
      return mints.has(mint)
    },
  }
}

/**
 * The tokenized stocks a swap may be asked for: the ticker map of Coingecko, the very one the After Hours feed and the
 * earnings events use (so a swap costs no Coingecko call of its own). Without live sources (demo mode) the map is the
 * one of the recording, so a demo needs no Coingecko key.
 */
export function createStockMints(sources: LiveSources | null, dir: string = fixturesDir): StockMints {
  if (sources === null) {
    const fixture = afterHoursFixtureSchema.parse(JSON.parse(readFileSync(`${dir}/${AFTER_HOURS_FIXTURE}`, 'utf8')))
    const mints = new Set(fixture.tokens.map((token) => token.mint))
    return { has: (mint) => Promise.resolve(mints.has(mint)) }
  }
  return stockMintsOf(sources.tickerMap)
}
