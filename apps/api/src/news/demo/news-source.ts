import type { NewsSource } from '../../angler/source'
import type { DemoDataset } from '../../demo/load'
import type { DemoStocks } from './stocks'

/** Serves the recording with the times it was recorded at, the same on every route; the clock is never read. */
export function createDemoNewsSource(data: DemoDataset, stocks: DemoStocks): NewsSource {
  return {
    latest(symbol, limit) {
      const items = [...data.news.filter((item) => item.coins?.includes(symbol)), ...stocks.newsOf(symbol)].sort(
        (a, b) => Date.parse(b.published_at) - Date.parse(a.published_at),
      )
      return Promise.resolve(items.slice(0, limit))
    },
  }
}
