import type { AfterHoursItem, Board, BoardEntry } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { orderMovers, rowFromEntry, rowsFromBoard } from './board-rows'
import type { BoardRow } from './market-board'

const MARKET = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}

function entry(ticker: string, overrides: Partial<BoardEntry> = {}): BoardEntry {
  return {
    ticker,
    company: `${ticker} Inc`,
    logoUrl: null,
    token: {
      mint: `${ticker}Mint`,
      symbol: `${ticker}x`,
      name: ticker,
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
      priceUsd: 100,
      rawPriceUsd: 100,
      multiplier: 1,
      multiplierSource: 'none',
      liquidityUsd: 1_000_000,
    },
    priceAtLastCloseUsd: 98,
    moveSinceLastClosePct: 2.04,
    series: [98, 99, 100],
    storiesSinceClose: 0,
    allVenues: null,
    deepPool: true,
    ...overrides,
  }
}

function story(ticker: string): AfterHoursItem {
  return {
    id: `${ticker}-1`,
    title: `${ticker} headline`,
    moveToOpenPct: 1.5,
    moveSessionPct: -0.5,
    ticker,
  } as AfterHoursItem
}

describe('rowFromEntry', () => {
  it('takes the price, the move, the line and the story count from the board entry', () => {
    const row = rowFromEntry(entry('AAPL', { storiesSinceClose: 3 }), undefined)
    expect(row).toMatchObject({
      ticker: 'AAPL',
      company: 'AAPL Inc',
      movePct: 2.04,
      stories: 3,
      series: [98, 99, 100],
      leadTitle: null,
      sessionPct: null,
      toOpenPct: null,
    })
    expect(row.token.priceUsd).toBe(100)
  })

  it('keeps the pool group and the gap of a noted pool price, and no gap below the note level', () => {
    const noted = { priceUsd: 2.73, poolGapPct: 2.9, gapNoted: true }
    const fwdi = entry('FWDI', {
      deepPool: false,
      allVenues: noted,
      token: { ...entry('FWDI').token, liquidityUsd: 41_000 },
    })
    expect(rowFromEntry(fwdi, undefined, 250_000)).toMatchObject({
      deepPool: false,
      notedGapPct: 2.9,
      smallPoolUsd: 41_000,
    })
    // A deep pool in the second group for its gap alone does not name its depth.
    const mstr = entry('MSTR', { deepPool: false, allVenues: noted })
    expect(rowFromEntry(mstr, undefined, 250_000).smallPoolUsd).toBeNull()
    const small = { ...noted, poolGapPct: 0.4, gapNoted: false }
    expect(rowFromEntry(entry('NVDA', { allVenues: small }), undefined).notedGapPct).toBeNull()
  })

  it('adds the headline and the session moves of the first story that the feed has for the stock', () => {
    expect(rowFromEntry(entry('AAPL'), story('AAPL'))).toMatchObject({
      leadTitle: 'AAPL headline',
      toOpenPct: 1.5,
      sessionPct: -0.5,
    })
  })
})

describe('rowsFromBoard', () => {
  const board: Board = {
    items: [entry('TSLA', { moveSinceLastClosePct: -4 }), entry('AAPL'), entry('KO', { moveSinceLastClosePct: 0 })],
    market: MARKET,
    asOf: '2026-12-12T10:00:00.000Z',
    deepPoolUsd: 250_000,
  }

  it('keeps every stock of the board in the order of the backend, with or without a story', () => {
    const rows = rowsFromBoard(board, [story('AAPL')])
    expect(rows.map((row) => row.ticker)).toEqual(['TSLA', 'AAPL', 'KO'])
    expect(rows.map((row) => row.leadTitle)).toEqual([null, 'AAPL headline', null])
  })
})

describe('orderMovers', () => {
  const rows: BoardRow[] = [
    entry('AAA', { moveSinceLastClosePct: 1 }),
    entry('BBB', { moveSinceLastClosePct: -5 }),
  ].map((item) => rowFromEntry(item, undefined))

  it('keeps the order of the board while the exchange is closed', () => {
    expect(orderMovers(rows, 'closed', true).map((row) => row.ticker)).toEqual(['AAA', 'BBB'])
  })

  it('orders rows built from the feed by the move, largest first', () => {
    expect(orderMovers(rows, 'closed', false).map((row) => row.ticker)).toEqual(['BBB', 'AAA'])
  })

  it('orders the board in the other states, since the backend order is for a closed exchange', () => {
    expect(orderMovers(rows, 'open', true).map((row) => row.ticker)).toEqual(['BBB', 'AAA'])
  })

  it('keeps the deep pools first in the other states too', () => {
    const mixed = [
      rowFromEntry(entry('THIN', { moveSinceLastClosePct: 9, deepPool: false }), undefined),
      rowFromEntry(entry('DEEP', { moveSinceLastClosePct: 1 }), undefined),
    ]
    expect(orderMovers(mixed, 'open', true).map((row) => row.ticker)).toEqual(['DEEP', 'THIN'])
    expect(orderMovers(mixed, 'just-closed', true).map((row) => row.ticker)).toEqual(['DEEP', 'THIN'])
  })
})
