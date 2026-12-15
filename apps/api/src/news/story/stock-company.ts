import type { TickerMap } from '../../ticker-map/build'
import { companyOf } from '../../ticker-map/rules'
import type { Company } from './names-company'

/** The company of a tokenized stock by its mint, found again only when the ticker map is rebuilt. */
export function stockCompanies(tickerMap: { get(): Promise<TickerMap> }): (mint: string) => Promise<Company | null> {
  const known = new WeakMap<TickerMap, ReadonlyMap<string, Company>>()
  return async (mint) => {
    const map = await tickerMap.get()
    let companies = known.get(map)
    if (companies === undefined) {
      companies = new Map(
        [...map.byTicker.values()].flat().map((row) => [row.mint, { ticker: row.ticker, name: companyOf(row.name) }]),
      )
      known.set(map, companies)
    }
    return companies.get(mint) ?? null
  }
}
