import type { AfterHoursItem, Holding, Portfolio } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { composeSnapshot, toAfterHoursRows, toPortfolioView } from './widget-model'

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
    const rows = toAfterHoursRows(feed, new Set(['AAPL']), new Set([MINT]), 2)
    expect(rows.map((row) => `${row.ticker}:${row.id}`)).toEqual(['NVDA:n2', 'AAPL:a1'])
  })

  // The widget has no article: its row starts at the last close of the exchange, not at the one before an article.
  it('measures the row from the last close', () => {
    const [row] = toAfterHoursRows(feed, new Set(['NVDA']), new Set(), 5)
    expect(row).toMatchObject({ moveSinceLastClosePct: 1.5, closeAt: '2026-12-04T21:00:00.000Z' })
    const [later] = toAfterHoursRows(
      {
        ...feed,
        items: [{ ...feed.items[1], market: { ...feed.items[1]?.market, lastCloseAt: '2026-12-07T21:00:00.000Z' } }],
      } as typeof feed,
      new Set(['NVDA']),
      new Set(),
      5,
    )
    expect(later?.closeAt).toBe('2026-12-07T21:00:00.000Z')
  })

  it('stops at the limit', () => {
    expect(toAfterHoursRows(feed, new Set(['AAPL', 'NVDA']), new Set(), 1)).toHaveLength(1)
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
      const rows = toAfterHoursRows(wide, new Set(['AAA']), new Set(), 3)
      expect(rows.map((row) => [row.ticker, row.followed])).toEqual([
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
      const rows = toAfterHoursRows({ ...wide, items: [...wide.items, old] }, new Set(), new Set(), 9)
      expect(rows.map((row) => row.ticker)).not.toContain('ZZZ')
    })

    it('shows the top movers alone for a user who follows nothing, and never a stock with no move', () => {
      const rows = toAfterHoursRows(wide, new Set(), new Set(), 5)
      expect(rows.map((row) => row.ticker)).toEqual(['BBB', 'CCC', 'EEE', 'AAA'])
      expect(rows.every((row) => !row.followed)).toBe(true)
    })
  })
})

describe('composeSnapshot', () => {
  const WALLET = '11111111111111111111111111111111'
  const now = new Date('2026-12-08T12:00:00.000Z')
  const later = new Date('2026-12-08T13:00:00.000Z')
  const base = { wallet: WALLET, sample: false, followed: ['NVDA'], demo: false, afterHoursRows: 3, portfolioRows: 3 }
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
