import type { AfterHoursItem, Board, BoardEntry, Holding, Portfolio } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { afterHoursRowsLabel, toAfterHoursRows } from './after-hours-rows'
import { composeSnapshot, toPortfolioView } from './widget-model'

const MINT = 'So11111111111111111111111111111111111111112'
const OTHER = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

const holding = (symbol: string, valueUsd: number | null, change24hPct: number | null): Holding => ({
  mint: MINT,
  symbol,
  name: symbol,
  logoUrl: null,
  amount: 1,
  priceUsd: valueUsd,
  valueUsd,
  change24hPct,
})

const portfolio = (holdings: Holding[]): Portfolio => ({
  wallet: '11111111111111111111111111111111',
  totalValueUsd: 120,
  change24hUsd: 3,
  change24hPct: 2.5,
  holdings,
  updatedAt: '2026-12-08T10:00:00.000Z',
})

describe('toPortfolioView', () => {
  it('names the holding with the biggest move, up or down, among the priced ones', () => {
    const view = toPortfolioView(portfolio([holding('SOL', 100, 2), holding('JUP', 10, -9), holding('X', null, 40)]), 3)
    expect(view.topMover).toEqual({ symbol: 'JUP', change24hPct: -9 })
    expect(view).toMatchObject({ totalValueUsd: 120, change24hPct: 2.5, priced: true })
  })

  it('values an empty wallet at its total, as the Portfolio tab does', () => {
    const view = toPortfolioView({ ...portfolio([]), totalValueUsd: 0, change24hUsd: 0, change24hPct: null }, 3)
    expect(view).toMatchObject({ totalValueUsd: 0, priced: true, topMover: null })
  })

  it('lists the largest priced holdings, as many as the widget has rows', () => {
    const view = toPortfolioView(
      portfolio([
        holding('A', 5, 1),
        holding('B', 50, -2),
        holding('C', null, null),
        holding('D', 20, null),
        holding('E', 9, 4),
      ]),
      3,
    )
    expect(view.holdings.map((row) => row.symbol)).toEqual(['B', 'D', 'E'])
  })

  it('has no top mover and no value when nothing is priced', () => {
    const view = toPortfolioView(portfolio([holding('X', null, null)]), 3)
    expect(view.topMover).toBeNull()
    expect(view.priced).toBe(false)
  })
})

const story = (id: string, ticker: string, mint: string, publishedAt: string): AfterHoursItem => ({
  id,
  title: id,
  summary: null,
  url: null,
  source: null,
  publishedAt,
  ticker,
  company: ticker,
  closedAtPublish: true,
  market: {
    exchange: 'XNAS',
    isOpen: false,
    lastCloseAt: '2026-12-04T21:00:00.000Z',
    lastOpenAt: '2026-12-04T14:30:00.000Z',
    nextOpenAt: '2026-12-07T14:30:00.000Z',
    nextCloseAt: '2026-12-07T21:00:00.000Z',
  },
  token: {
    mint,
    symbol: `${ticker}x`,
    name: ticker,
    issuer: 'x',
    logoUrl: null,
    priceUsd: 100,
    rawPriceUsd: null,
    multiplier: 1,
    multiplierSource: 'none',
    liquidityUsd: null,
  },
  closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
  priceAtLastCloseUsd: 100,
  moveSinceLastClosePct: 1.5,
  moveSinceClosePct: 0.5,
  moveSincePublishPct: null,
  moveToOpenPct: null,
  moveSessionPct: null,
  thinLiquidity: false,
})

// The rows of a feed alone: a backend that sent no board.
function feedRows(
  feed: { unreliable: never[]; asOf: string; items: AfterHoursItem[] },
  followed: string[],
  held: string[],
  limit: number,
) {
  return toAfterHoursRows({ feed, board: undefined, followed: new Set(followed), heldMints: new Set(held), limit })
}

describe('toAfterHoursRows', () => {
  const feed = {
    unreliable: [],
    asOf: '2026-12-06T10:00:00.000Z',
    items: [
      story('a1', 'AAPL', OTHER, '2026-12-05T10:00:00.000Z'),
      story('n1', 'NVDA', MINT, '2026-12-05T11:00:00.000Z'),
      story('n2', 'NVDA', MINT, '2026-12-05T12:00:00.000Z'),
      story('t1', 'TSLA', 'T'.repeat(32), '2026-12-05T13:00:00.000Z'),
    ],
  }

  it('keeps the followed and the held stocks, one row each, with the newest story', () => {
    const result = feedRows(feed, ['AAPL'], [MINT], 2)
    expect(result.map((row) => `${row.ticker}:${row.id}`)).toEqual(['NVDA:n2', 'AAPL:a1'])
  })

  // The widget has no article: its row starts at the last close of the exchange, not at the one before an article.
  it('measures the row from the last close', () => {
    const [row] = feedRows(feed, ['NVDA'], [], 5)
    expect(row).toMatchObject({ moveSinceLastClosePct: 1.5, closeAt: '2026-12-04T21:00:00.000Z' })
    const [later] = feedRows(
      {
        ...feed,
        items: [{ ...feed.items[1], market: { ...feed.items[1]?.market, lastCloseAt: '2026-12-07T21:00:00.000Z' } }],
      } as typeof feed,
      ['NVDA'],
      [],
      5,
    )
    expect(later?.closeAt).toBe('2026-12-07T21:00:00.000Z')
  })

  it('stops at the limit', () => {
    expect(feedRows(feed, ['AAPL', 'NVDA'], [], 1)).toHaveLength(1)
  })

  describe('fill rule', () => {
    const moved = (id: string, ticker: string, pct: number | null): AfterHoursItem => ({
      ...story(id, ticker, ticker.padEnd(32, '1'), '2026-12-05T10:00:00.000Z'),
      moveSinceLastClosePct: pct,
    })
    const wide = {
      ...feed,
      items: [
        moved('a', 'AAA', 0.5),
        moved('b', 'BBB', -3),
        moved('c', 'CCC', 2),
        moved('d', 'DDD', null),
        moved('e', 'EEE', -1),
      ],
    }

    it('fills the rows a user leaves free with the biggest moves, up or down, after the stocks of the user', () => {
      const result = feedRows(wide, ['AAA'], [], 3)
      expect(result.map((row) => [row.ticker, row.followed])).toEqual([
        ['AAA', true],
        ['BBB', false],
        ['CCC', false],
      ])
    })

    it('does not fill a row with a story from before the last close, which the exchange has traded on', () => {
      const old = {
        ...moved('z', 'ZZZ', 9),
        publishedAt: '2026-12-01T10:00:00.000Z',
      }
      const filled = feedRows({ ...wide, items: [...wide.items, old] }, [], [], 9)
      expect(filled.map((row) => row.ticker)).not.toContain('ZZZ')
    })

    it('shows the top movers alone for a user who follows nothing, and never a stock with no move', () => {
      const result = feedRows(wide, [], [], 5)
      expect(result.map((row) => row.ticker)).toEqual(['BBB', 'CCC', 'EEE', 'AAA'])
      expect(result.every((row) => !row.followed)).toBe(true)
    })
  })
})

describe('toAfterHoursRows with a board', () => {
  const market = story('x', 'X', MINT, '2026-12-05T10:00:00.000Z').market
  const entry = (ticker: string, move: number): BoardEntry => ({
    ticker,
    company: ticker,
    logoUrl: null,
    token: { ...story('x', ticker, ticker.padEnd(32, '1'), '2026-12-05T10:00:00.000Z').token, priceUsd: 50 },
    priceAtLastCloseUsd: 49,
    moveSinceLastClosePct: move,
    series: [49, 50],
    storiesSinceClose: 0,
    allVenues: null,
    deepPool: true,
  })
  // The board of 12 December 2026 in Movers order; the feed had stories for ANT and AMZN only.
  const board: Board = {
    items: [entry('MSTR', 3.45), entry('HOOD', 3.4), entry('CRCL', 3.01), entry('NVDA', 0.09)],
    market,
    asOf: '2026-12-12T18:00:00.000Z',
    deepPoolUsd: 250_000,
  }
  const feed = {
    unreliable: [],
    asOf: '2026-12-12T18:00:00.000Z',
    items: [
      story('ant', 'ANT', 'A'.repeat(32), '2026-12-12T01:00:00.000Z'),
      story('amzn', 'AMZN', OTHER, '2026-12-12T14:00:00.000Z'),
    ],
  }
  const withBoard = (followed: string[]) =>
    toAfterHoursRows({ feed, board, followed: new Set(followed), heldMints: new Set(), limit: 3 })

  it('fills a widget with nothing followed from the first rows of Movers, not from the stocks with news', () => {
    const result = withBoard([])
    expect(result.map((row) => row.ticker)).toEqual(['MSTR', 'HOOD', 'CRCL'])
    expect(afterHoursRowsLabel(result)).toBe('Top movers')
  })

  it('puts a followed stock first, then the top movers, and says so', () => {
    const result = withBoard(['NVDA'])
    expect(result.map((row) => [row.ticker, row.followed])).toEqual([
      ['NVDA', true],
      ['MSTR', false],
      ['HOOD', false],
    ])
    expect(result[0]?.id).toBeNull()
    expect(afterHoursRowsLabel(result)).toBe('Following + top movers')
  })

  it('links a followed stock with a story to its newest story', () => {
    const result = withBoard(['AMZN'])
    expect(result[0]).toMatchObject({ ticker: 'AMZN', id: 'amzn', followed: true })
  })

  it('says "Following" when every row is a stock of the user', () => {
    expect(afterHoursRowsLabel([{ followed: true }, { followed: true }])).toBe('Following')
  })
})

describe('composeSnapshot', () => {
  const WALLET = '11111111111111111111111111111111'
  const now = new Date('2026-12-08T12:00:00.000Z')
  const later = new Date('2026-12-08T13:00:00.000Z')
  const base = {
    wallet: WALLET,
    sample: false,
    followed: ['NVDA'],
    demo: false,
    afterHoursRows: 3,
    portfolioRows: 3,
    board: undefined,
  }
  const feed = {
    unreliable: [],
    asOf: '2026-12-06T10:00:00.000Z',
    items: [story('n1', 'NVDA', MINT, '2026-12-05T11:00:00.000Z')],
  }
  const first = composeSnapshot(null, { ...base, now, portfolio: portfolio([holding('SOL', 100, 2)]), feed })

  it('keeps what did not load, with its time, and the followed list when it could not be read', () => {
    const failed = composeSnapshot(first, {
      ...base,
      now: later,
      portfolio: undefined,
      feed: undefined,
      followed: undefined,
      demo: undefined,
    })
    expect(failed).toEqual(first)
  })

  it('marks the sample wallet, and drops the mark when a wallet of the user replaces it', () => {
    const sample = composeSnapshot(first, { ...base, now: later, sample: true, portfolio: undefined, feed: undefined })
    expect(sample.sample).toBe(true)
    expect(
      composeSnapshot(sample, { ...base, wallet: OTHER, now: later, portfolio: undefined, feed: undefined }).sample,
    ).toBe(false)
  })

  it('forgets the portfolio and the rows of another wallet, or of none, but keeps the followed stocks', () => {
    for (const wallet of [OTHER, null]) {
      const other = composeSnapshot(first, {
        ...base,
        wallet,
        now: later,
        portfolio: undefined,
        feed: undefined,
        followed: undefined,
      })
      expect(other).toMatchObject({ wallet, portfolio: null, afterHours: [], heldMints: [], followed: ['NVDA'] })
    }
  })
})
