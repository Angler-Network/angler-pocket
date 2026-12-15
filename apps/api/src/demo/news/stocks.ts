import { tickerKey } from '@angler-pocket/shared'
import { existsSync } from 'node:fs'

import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from '../after-hours'
import type { DemoToken } from '../schema'
import { readFixture } from '../recorded-reads'
import { companyOf } from '../../ticker-map/rules'
import type { Company } from '../../news/story/names-company'
import type { AnglerNewsItem } from '../../angler/schema'

export type DemoStocks = {
  tokens: DemoToken[]
  /** The recorded news about the company of a token, tagged with the symbol of that token as Angler tags a coin. */
  newsOf(symbol: string): AnglerNewsItem[]
  /** The company of a recorded token, as the ticker map gives it in live mode. */
  companyOf: (mint: string) => Company | undefined
}

/**
 * The tokenized stocks of the After Hours recording and its news, so that the token route answers for a stock as live mode
 * does. The recording keeps no importance score for an item: each one passed the floor of the feed, which is the score given.
 * A recording without that file has no stocks.
 */
export function loadDemoStocks(dir: string, importance: number): DemoStocks {
  if (!existsSync(`${dir}/${AFTER_HOURS_FIXTURE}`)) return { tokens: [], newsOf: () => [], companyOf: () => undefined }
  const fixture = readFixture(dir, AFTER_HOURS_FIXTURE, afterHoursFixtureSchema)
  const companies = new Map(
    fixture.tokens.map((row) => [row.mint, { ticker: row.ticker, name: companyOf(row.name) }] as const),
  )
  const tickerOf = new Map(fixture.tokens.map((row) => [row.symbol, tickerKey(row.ticker)]))
  return {
    tokens: fixture.tokens.map((row) => ({ symbol: row.symbol, name: row.name, mint: row.mint, stablecoin: false })),
    companyOf: (mint) => companies.get(mint),
    newsOf(symbol) {
      const ticker = tickerOf.get(symbol)
      if (ticker === undefined) return []
      return fixture.news
        .filter((item) => item.entities.some((entity) => tickerKey(entity.canonical_id) === ticker))
        .map((item) => ({ ...item, importance_score: importance, coins: [symbol] }))
    },
  }
}
