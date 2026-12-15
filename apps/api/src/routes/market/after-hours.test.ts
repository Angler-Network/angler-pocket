import { afterHoursFeedSchema, boardSchema } from '@angler-pocket/shared'
import { readFileSync } from 'node:fs'

import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { MarketCalendarRangeError } from '../../market/state'
import { UpstreamError } from '../../core/upstream'
import { afterHoursRoutes } from './after-hours'
import { fixturesDir } from '../../demo/schema'
import { testConfig } from '../../../test-support/helpers'

const app = createApp(testConfig)
const recordedAt = (JSON.parse(readFileSync(`${fixturesDir}after-hours.json`, 'utf8')) as { recordedAt: string })
  .recordedAt

describe('GET /after-hours in demo mode', () => {
  it('serves the recorded feed, as of the recording, in the shape of the shared contract', async () => {
    const response = await app.request('/after-hours')
    expect(response.status).toBe(200)
    const feed = afterHoursFeedSchema.parse(await response.json())
    expect(feed.items.length).toBeGreaterThan(0)
    expect(feed.asOf).toBe(recordedAt)
  })

  it('has only news that came out while the exchange was closed, with a move on Solana for some of it', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    expect(feed.items.length).toBeGreaterThan(0)
    expect(feed.items.every((item) => item.closedAtPublish)).toBe(true)
    // The headline of the card is the move since the last close: a recording where it is null everywhere shows dashes.
    expect(feed.items.some((item) => item.moveSinceLastClosePct !== null && item.moveSincePublishPct !== null)).toBe(
      true,
    )
    expect(feed.items.some((item) => item.moveSinceLastClosePct !== null && !item.market.isOpen)).toBe(true)
  })

  it('has each news item once, and no stock whose pool is under the floor', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    const ids = feed.items.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(feed.items.every((item) => (item.token.liquidityUsd ?? 0) >= testConfig.afterHours.liquidityFloorUsd)).toBe(
      true,
    )
    // A story that is left out for its price is listed, never in both.
    expect(feed.unreliable.filter((story) => ids.includes(story.id))).toEqual([])
  })

  it('stays at the recording whatever the clock says', async () => {
    const fresh = createApp(testConfig)
    vi.useFakeTimers({ now: new Date('2030-06-01T12:00:00Z') })
    try {
      const feed = afterHoursFeedSchema.parse(await (await fresh.request('/after-hours')).json())
      expect(feed.asOf).toBe(recordedAt)
      expect(feed.items.length).toBeGreaterThan(0)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('GET /after-hours/board in demo mode', () => {
  it('lists every stock of the recording with a reliable price: deep pools first, each group by the largest move', async () => {
    const response = await app.request('/after-hours/board')
    expect(response.status).toBe(200)
    const board = boardSchema.parse(await response.json())
    expect(board.asOf).toBe(recordedAt)
    expect(board.items.length).toBeGreaterThan(0)
    const groups = board.items.map((entry) => entry.deepPool)
    expect(groups).toEqual([...groups].sort((a, b) => Number(b) - Number(a)))
    for (const deep of [true, false]) {
      const moves = board.items
        .filter((entry) => entry.deepPool === deep)
        .map((entry) => Math.abs(entry.moveSinceLastClosePct))
      expect(moves).toEqual([...moves].sort((a, b) => b - a))
    }
    for (const entry of board.items) {
      expect(entry.token.liquidityUsd ?? 0).toBeGreaterThanOrEqual(testConfig.afterHours.liquidityFloorUsd)
      expect(entry.series[0]).toBe(entry.priceAtLastCloseUsd)
      expect(entry.series.length).toBeLessThanOrEqual(testConfig.afterHours.boardSparklinePoints)
    }
  })

  it('counts the stories of the feed since the close for each stock', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    const board = boardSchema.parse(await (await app.request('/after-hours/board')).json())
    for (const entry of board.items) {
      const stories = feed.items.filter(
        (item) => item.ticker === entry.ticker && Date.parse(item.publishedAt) >= Date.parse(board.market.lastCloseAt),
      )
      expect(entry.storiesSinceClose).toBe(stories.length)
    }
    expect(board.items.some((entry) => entry.storiesSinceClose > 0)).toBe(true)
  })
})

describe('GET /after-hours when the feed cannot be built', () => {
  it.each<[string, Error, number, string]>([
    ['a source is down', new UpstreamError('angler', 'angler responded 503', 503), 502, 'upstream_unavailable'],
    [
      'the calendar ends before today',
      new MarketCalendarRangeError('XNYS', new Date('2031-01-01T00:00:00Z'), 'after'),
      503,
      'market_calendar_expired',
    ],
  ])('answers the code that the app knows when %s', async (_name, failure, status, code) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const response = await afterHoursRoutes(
      { feed: () => Promise.reject(failure) },
      { board: () => Promise.reject(failure) },
    ).request('/after-hours')
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ error: code })
    vi.restoreAllMocks()
  })
})
