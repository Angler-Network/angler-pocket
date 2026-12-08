import { readFileSync } from 'node:fs'

import { createCoingeckoClient } from '../coingecko/client'
import type { Config } from '../config'
import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from '../after-hours/demo'
import { fixturesDir } from '../demo/schema'
import type { TickerMap } from '../ticker-map/build'
import { createTickerMap } from '../ticker-map/service'
import type { Fetch } from '../upstream'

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
 * The tokenized stocks a swap may be asked for: the ticker map of Coingecko, the same one the After Hours feed uses. In
 * demo mode the map is the one of the recording, so a demo needs no Coingecko key.
 */
export function createStockMints(config: Config, fetchImpl: Fetch, dir: string = fixturesDir): StockMints {
  if (config.demo) {
    const fixture = afterHoursFixtureSchema.parse(JSON.parse(readFileSync(`${dir}/${AFTER_HOURS_FIXTURE}`, 'utf8')))
    const mints = new Set(fixture.tokens.map((token) => token.mint))
    return { has: (mint) => Promise.resolve(mints.has(mint)) }
  }
  return stockMintsOf(createTickerMap(config, createCoingeckoClient(config, fetchImpl)))
}
