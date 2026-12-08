import type { NewsSource } from '../source'
import type { DemoDataset } from '../../demo/load'

/** Replays the recording as if it was made just now, so the demo always looks fresh. */
export function createDemoNewsSource(data: DemoDataset, now: () => Date): NewsSource {
  return {
    latest(symbol, limit) {
      const shift = now().getTime() - data.recordedAt
      const items = data.news
        .filter((item) => item.coins?.includes(symbol))
        .map((item) => ({ ...item, published_at: new Date(Date.parse(item.published_at) + shift).toISOString() }))
        .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
      return Promise.resolve(items.slice(0, limit))
    },
  }
}
