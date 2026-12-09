import { existsSync } from 'node:fs'

import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from '../../after-hours/demo'
import type { DemoToken } from '../../demo/schema'
import { readFixture } from '../../demo/recorded-reads'
import { tickerKey } from '../../ticker-map/rules'
import type { AnglerNewsItem } from '../angler-schema'

export type DemoStocks = {
  tokens: DemoToken[]
  /** The recorded news about the company of a token, tagged with the symbol of that token as Angler tags a coin. */
  newsOf(symbol: string): AnglerNewsItem[]
}

/**
 * The tokenized stocks of the After Hours recording and its news, so that the token route answers for a stock as live mode
 * does. The recording keeps no importance score for an item: each one passed the floor of the feed, which is the score given.
 * A recording without that file has no stocks.
 */
export function loadDemoStocks(dir: string, importance: number): DemoStocks {
  if (!existsSync(`${dir}/${AFTER_HOURS_FIXTURE}`)) return { tokens: [], newsOf: () => [] }
  const fixture = readFixture(dir, AFTER_HOURS_FIXTURE, afterHoursFixtureSchema)
  const tickerOf = new Map(fixture.tokens.map((row) => [row.symbol, tickerKey(row.ticker)]))
  return {
    tokens: fixture.tokens.map((row) => ({ symbol: row.symbol, name: row.name, mint: row.mint, stablecoin: false })),
    newsOf(symbol) {
      const ticker = tickerOf.get(symbol)
      if (ticker === undefined) return []
      return fixture.news
        .filter((item) => item.entities.some((entity) => tickerKey(entity.canonical_id) === ticker))
        .map((item) => ({ ...item, importance_score: importance, coins: [symbol] }))
    },
  }
}
