import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { buildBoard, buildNewsSections, followingList, mostLiquid } from './market-board'

const CLOSE = '2026-12-11T21:00:00.000Z'

function item(overrides: Partial<AfterHoursItem> & { ticker: string }): AfterHoursItem {
  return {
    id: `${overrides.ticker}-1`,
    title: 'Headline',
    summary: null,
    url: 'https://example.com/a',
    source: 'Reuters',
    publishedAt: '2026-12-12T08:00:00.000Z',
    company: overrides.ticker,
    closedAtPublish: true,
    market: { exchange: 'XNYS', isOpen: false, lastCloseAt: CLOSE, nextOpenAt: '2026-12-14T14:30:00.000Z' },
    token: {
      mint: `${overrides.ticker}Mint`,
      symbol: `${overrides.ticker}x`,
      name: overrides.ticker,
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
      priceUsd: 100,
      rawPriceUsd: 100,
      multiplier: 1,
      multiplierSource: 'none',
      liquidityUsd: 1_000_000,
    },
    closeBeforePublishAt: CLOSE,
    moveSinceLastClosePct: 0,
    moveSinceClosePct: 0,
    moveSincePublishPct: 0,
    thinLiquidity: false,
    ...overrides,
  } as AfterHoursItem
}

describe('buildBoard', () => {
  it('sorts by the size of the move, either way, and puts an unknown move last', () => {
    const board = buildBoard([
      item({ ticker: 'AAPL', moveSinceLastClosePct: 0.4 }),
      item({ ticker: 'NVDA', moveSinceLastClosePct: -3.07 }),
      item({ ticker: 'TSLA', moveSinceLastClosePct: null }),
      item({ ticker: 'AVGO', moveSinceLastClosePct: 1.12 }),
    ])
    expect(board.map((row) => row.ticker)).toEqual(['NVDA', 'AVGO', 'AAPL', 'TSLA'])
  })

  it('makes one row per ticker, counts the stories since the close and opens the first story', () => {
    const board = buildBoard([
      item({ ticker: 'NVDA', id: 'a', moveSinceLastClosePct: -3 }),
      item({ ticker: 'NVDA', id: 'b', publishedAt: '2026-12-10T10:00:00.000Z' }),
      item({ ticker: 'NVDA', id: 'c', publishedAt: '2026-12-12T09:00:00.000Z' }),
    ])
    expect(board).toHaveLength(1)
    expect(board[0]).toMatchObject({ ticker: 'NVDA', stories: 2, leadId: 'a', movePct: -3 })
  })

  it('leaves out a ticker with no price', () => {
    const unpriced = item({ ticker: 'JNJ' })
    unpriced.token = { ...unpriced.token, priceUsd: null }
    expect(buildBoard([unpriced, item({ ticker: 'KO' })]).map((row) => row.ticker)).toEqual(['KO'])
  })
})

describe('buildNewsSections', () => {
  it('splits at the last close and sorts each part newest first', () => {
    const { earlier, recent } = buildNewsSections([
      item({ ticker: 'A', id: 'old', publishedAt: '2026-12-10T10:00:00.000Z' }),
      item({ ticker: 'B', id: 'new', publishedAt: '2026-12-12T10:00:00.000Z' }),
      item({ ticker: 'C', id: 'mid', publishedAt: '2026-12-11T22:00:00.000Z' }),
      item({ ticker: 'D', id: 'older', publishedAt: '2026-12-09T10:00:00.000Z' }),
    ])
    expect(recent.map((story) => story.id)).toEqual(['new', 'mid'])
    expect(earlier.map((story) => story.id)).toEqual(['old', 'older'])
  })
})

describe('following', () => {
  const rows = buildBoard([
    item({ ticker: 'NVDA', moveSinceLastClosePct: -3 }),
    item({ ticker: 'TSLA', moveSinceLastClosePct: 2 }),
    item({ ticker: 'KO', moveSinceLastClosePct: 1 }),
  ])

  it('takes followed tickers and held mints, in board order', () => {
    expect(followingList(rows, ['KO'], new Set(['NVDAMint'])).rows.map((row) => row.ticker)).toEqual(['NVDA', 'KO'])
  })

  it('keeps a followed ticker that the feed has no story for, so it can be unfollowed', () => {
    expect(followingList(rows, ['KO', 'MU'], new Set())).toMatchObject({ missing: ['MU'] })
    expect(followingList(rows, [], new Set())).toEqual({ rows: [], missing: [] })
  })

  it('offers the most liquid stocks first', () => {
    const liquid = rows.map((row) =>
      row.ticker === 'KO' ? { ...row, token: { ...row.token, liquidityUsd: 9_000_000 } } : row,
    )
    expect(mostLiquid(liquid, 2).map((row) => row.ticker)).toEqual(['KO', 'NVDA'])
  })
})
