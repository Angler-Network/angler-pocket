import { readFileSync } from 'node:fs'

import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from '../demo/after-hours'
import { fixturesDir } from '../demo/schema'
import { stockMintsOf, type StockMints } from '../stock-guard/stock-mints'
import type { LiveSources } from './live-sources'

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
