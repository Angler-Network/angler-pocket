import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { buildBoard, buildNewsSections, followingList, mostLiquid, orderBoard, rowMove } from './market-board'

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
    market: {
      exchange: 'XNYS',
      isOpen: false,
      lastCloseAt: CLOSE,
      lastOpenAt: '2026-12-11T14:30:00.000Z',
      nextOpenAt: '2026-12-14T14:30:00.000Z',
      nextCloseAt: '2026-12-14T21:00:00.000Z',
    },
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
    moveToOpenPct: null,
    moveSessionPct: null,
    thinLiquidity: false,
    ...overrides,
  } as AfterHoursItem
}

describe('orderBoard', () => {
  const liquid = (liquidityUsd: number) => ({ liquidityUsd }) as Partial<AfterHoursItem['token']>
  const feed = [
    item({
      ticker: 'AAPL',
      moveSinceLastClosePct: 0.4,
      moveSessionPct: -5,
      token: { ...item({ ticker: 'AAPL' }).token, ...liquid(3_000_000) },
    }),
    item({ ticker: 'NVDA', moveSinceLastClosePct: -3.07, moveSessionPct: 0.2 }),
    item({ ticker: 'TSLA', moveSinceLastClosePct: null, moveSessionPct: null }),
    item({
      ticker: 'AVGO',
      moveSinceLastClosePct: 1.12,
      moveSessionPct: 2,
      token: { ...item({ ticker: 'AVGO' }).token, ...liquid(500_000) },
    }),
  ]

  it.each([
    // Closed: the size of the move since the close, either way, an unknown move last.
    { phase: 'closed', order: ['NVDA', 'AVGO', 'AAPL', 'TSLA'] },
    // Just closed: no move to sort by yet, so the most traded stock leads.
    { phase: 'just-closed', order: ['AAPL', 'NVDA', 'TSLA', 'AVGO'] },
    // Open: the size of today's move.
    { phase: 'open', order: ['AAPL', 'AVGO', 'NVDA', 'TSLA'] },
  ] as const)('orders the board for the $phase state', ({ order, phase }) => {
    expect(orderBoard(buildBoard(feed), phase).map((row) => row.ticker)).toEqual(order)
  })

  it("shows today's move while the exchange is open and the move since the close otherwise", () => {
    const [row] = buildBoard([item({ ticker: 'NVDA', moveSinceLastClosePct: -3, moveSessionPct: 1.5 })])
    expect(row && rowMove(row, 'open')).toBe(1.5)
    expect(row && rowMove(row, 'closed')).toBe(-3)
  })

  it('falls back to the move since the close for a stock with no session move, such as one with no story', () => {
    const [row] = buildBoard([item({ ticker: 'KO', moveSinceLastClosePct: 0.7, moveSessionPct: null })])
    expect(row && rowMove(row, 'open')).toBe(0.7)
  })
})

describe('buildBoard', () => {
  it('makes one row per ticker, counts the stories since the close and heads it with the first story', () => {
    const board = buildBoard([
      item({ ticker: 'NVDA', id: 'a', title: 'First', moveSinceLastClosePct: -3 }),
      item({ ticker: 'NVDA', id: 'b', publishedAt: '2026-12-10T10:00:00.000Z' }),
      item({ ticker: 'NVDA', id: 'c', publishedAt: '2026-12-12T09:00:00.000Z' }),
    ])
    expect(board).toHaveLength(1)
    expect(board[0]).toMatchObject({ ticker: 'NVDA', stories: 2, leadTitle: 'First', movePct: -3 })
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
  const rows = orderBoard(
    buildBoard([
      item({ ticker: 'NVDA', moveSinceLastClosePct: -3 }),
      item({ ticker: 'TSLA', moveSinceLastClosePct: 2 }),
      item({ ticker: 'KO', moveSinceLastClosePct: 1 }),
    ]),
    'closed',
  )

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
