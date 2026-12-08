import type { AfterHoursItem } from '@angler-pocket/shared'

type Story = Pick<AfterHoursItem, 'ticker'>

export type StoryGroup<T extends Story> = { lead: T; more: number }

/**
 * One group per ticker, in the order the backend ranks the feed: the first story of a ticker leads and the others are
 * counted. The detail screen lists the others, so no story drops out of the app.
 */
export function groupByTicker<T extends Story>(items: readonly T[]): StoryGroup<T>[] {
  const groups = new Map<string, StoryGroup<T>>()
  for (const item of items) {
    const group = groups.get(item.ticker)
    if (group === undefined) groups.set(item.ticker, { lead: item, more: 0 })
    else group.more += 1
  }
  return [...groups.values()]
}

/** The line under the lead story, for example "2 more stories about NVDA". */
export function formatMoreStories(count: number, ticker: string): string {
  return `${count} more ${count === 1 ? 'story' : 'stories'} about ${ticker}`
}
