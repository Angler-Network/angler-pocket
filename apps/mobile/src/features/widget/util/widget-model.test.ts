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
    const view = toPortfolioView(portfolio([holding('SOL', 100, 2), holding('JUP', 10, -9), holding('X', null, 40)]))
    expect(view.topMover).toEqual({ symbol: 'JUP', change24hPct: -9 })
    expect(view).toMatchObject({ totalValueUsd: 120, change24hPct: 2.5, priced: true })
  })

  it('has no top mover and no value when nothing is priced', () => {
    const view = toPortfolioView(portfolio([holding('X', null, null)]))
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
    nextOpenAt: '2026-12-07T14:30:00.000Z',
  },
  token: { mint, symbol: `${ticker}x`, name: ticker, issuer: 'x', logoUrl: null, priceUsd: null, liquidityUsd: null },
  closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
  moveSinceClosePct: 1.5,
  moveSincePublishPct: null,
})

describe('toAfterHoursRows', () => {
  const feed = {
    asOf: '2026-12-06T10:00:00.000Z',
    items: [
      story('a1', 'AAPL', OTHER, '2026-12-05T10:00:00.000Z'),
      story('n1', 'NVDA', MINT, '2026-12-05T11:00:00.000Z'),
      story('n2', 'NVDA', MINT, '2026-12-05T12:00:00.000Z'),
      story('t1', 'TSLA', 'T'.repeat(32), '2026-12-05T13:00:00.000Z'),
    ],
  }

  it('keeps the followed and the held stocks, one row each, with the newest story', () => {
    const rows = toAfterHoursRows(feed, new Set(['AAPL']), new Set([MINT]), 5)
    expect(rows.map((row) => `${row.ticker}:${row.id}`)).toEqual(['NVDA:n2', 'AAPL:a1'])
  })

  it('stops at the limit and shows nothing for a user who follows nothing', () => {
    expect(toAfterHoursRows(feed, new Set(['AAPL', 'NVDA']), new Set(), 1)).toHaveLength(1)
    expect(toAfterHoursRows(feed, new Set(), new Set(), 5)).toEqual([])
  })
})

describe('composeSnapshot', () => {
  const WALLET = '11111111111111111111111111111111'
  const now = new Date('2026-12-08T12:00:00.000Z')
  const base = { wallet: WALLET, now, followed: ['NVDA'], demo: false, afterHoursRows: 3 }
  const feed = {
    asOf: '2026-12-06T10:00:00.000Z',
    items: [story('n1', 'NVDA', MINT, '2026-12-05T11:00:00.000Z')],
  }

  it('builds both views from what loaded', () => {
    const snapshot = composeSnapshot(null, { ...base, portfolio: portfolio([holding('SOL', 100, 2)]), feed })
    expect(snapshot.portfolio?.topMover?.symbol).toBe('SOL')
    expect(snapshot.heldMints).toEqual([MINT])
    expect(snapshot.afterHours.map((row) => row.ticker)).toEqual(['NVDA'])
    expect(snapshot.asOf).toBe(feed.asOf)
  })

  it('keeps the saved part of the same wallet when a request failed', () => {
    const first = composeSnapshot(null, { ...base, portfolio: portfolio([holding('SOL', 100, 2)]), feed })
    const second = composeSnapshot(first, { ...base, portfolio: undefined, feed: undefined, demo: undefined })
    expect(second.portfolio).toEqual(first.portfolio)
    expect(second.afterHours).toEqual(first.afterHours)
    expect(second.heldMints).toEqual(first.heldMints)
  })

  it('forgets everything saved for another wallet', () => {
    const first = composeSnapshot(null, { ...base, portfolio: portfolio([holding('SOL', 100, 2)]), feed })
    const other = composeSnapshot(first, { ...base, wallet: OTHER, portfolio: undefined, feed: undefined })
    expect(other.portfolio).toBeNull()
    expect(other.afterHours).toEqual([])
    expect(other.heldMints).toEqual([])
  })
})
