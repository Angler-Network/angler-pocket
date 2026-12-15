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
