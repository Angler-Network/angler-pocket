import type { AfterHoursFeed, Board } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { boardExample, stockExample } from '../discovery/examples'
import { createStockDetail } from './stock-detail'

const nextOpenStub = { ...stockExample.nextOpen, ticker: 'BRK.B', asOf: boardExample.asOf, market: boardExample.market }
const entry = boardExample.items[0]
const story = (id: string, ticker: string, publishedAt: string) =>
  ({ id, ticker, publishedAt }) as AfterHoursFeed['items'][number]

const board: Board = {
  ...boardExample,
  items: entry ? [{ ...entry, ticker: 'BRK.B' }] : [],
}
const feed: AfterHoursFeed = {
  items: [
    story('new', 'BRK-B', '2026-12-12T01:00:00.000Z'),
    story('old', 'BRK.B', '2026-12-10T01:00:00.000Z'),
    story('other', 'NVDA', '2026-12-12T01:00:00.000Z'),
  ],
  unreliable: [],
  asOf: boardExample.asOf,
}

describe('createStockDetail', () => {
  const stockOf = createStockDetail(
    () => Promise.resolve(board),
    () => Promise.resolve(feed),
    () => Promise.resolve(nextOpenStub),
  )

  it('finds a share class however it is written, with the stories since the last close of that stock only', async () => {
    for (const asked of ['BRK.B', 'brk-b', 'BRKB']) {
      const found = await stockOf(asked)
      expect(found?.stock.ticker).toBe('BRK.B')
      expect(found?.stories.map((item) => item.id)).toEqual(['new'])
      expect(found?.nextOpen.status).toBe('market-open')
    }
  })

  it('has no stock for a ticker that is not on the board', async () => {
    expect(await stockOf('ZZZZ')).toBeNull()
  })
})
