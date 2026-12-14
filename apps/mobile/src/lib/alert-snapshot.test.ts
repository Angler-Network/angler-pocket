import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { alertSnapshotSchema, makeSnapshot, sinceAlert, withSnapshot } from './alert-snapshot'

const MINT = 'So11111111111111111111111111111111111111112'
const OTHER_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const CREATED = new Date('2026-12-13T22:45:00.000Z')
const READ_AT = '2026-12-13T22:44:00.000Z'
const LATER = '2026-12-14T06:00:00.000Z'

function item(overrides: Partial<AfterHoursItem> = {}, price: number | null = 100): AfterHoursItem {
  return {
    id: 'n1',
    title: 'Nvidia unveils a new chip',
    summary: null,
    url: null,
    source: 'Reuters',
    publishedAt: '2026-12-13T22:30:00.000Z',
    ticker: 'NVDA',
    company: 'NVIDIA',
    closedAtPublish: true,
    market: {
      exchange: 'XNAS',
      isOpen: false,
      lastCloseAt: '2026-12-11T21:00:00.000Z',
      lastOpenAt: '2026-12-11T14:30:00.000Z',
      nextOpenAt: '2026-12-14T14:30:00.000Z',
      nextCloseAt: '2026-12-14T21:00:00.000Z',
    },
    token: {
      mint: MINT,
      symbol: 'NVDAx',
      name: 'NVIDIA xStock',
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
      priceUsd: price,
      rawPriceUsd: null,
      multiplier: 1,
      multiplierSource: 'none',
      liquidityUsd: null,
    },
    closeBeforePublishAt: '2026-12-11T21:00:00.000Z',
    priceAtLastCloseUsd: 100,
    moveSinceLastClosePct: null,
    moveSinceClosePct: null,
    moveSincePublishPct: null,
    moveToOpenPct: null,
    moveSessionPct: null,
    thinLiquidity: false,
    ...overrides,
  }
}

const alerted = item()
const snapshot = makeSnapshot(
  alerted,
  { asOf: READ_AT, items: [alerted, item({ id: 'n0' }), item({ id: 'x', ticker: 'AAPL' })] },
  CREATED,
)

describe('makeSnapshot', () => {
  it('keeps the price, the read time and the stories of the stock that the feed had', () => {
    expect(snapshot).toMatchObject({
      storyId: 'n1',
      mint: MINT,
      priceUsd: 100,
      readAt: READ_AT,
      createdAt: CREATED.toISOString(),
      knownIds: ['n1', 'n0'],
    })
  })

  it('is valid for the schema it is saved under', () => {
    expect(alertSnapshotSchema.safeParse(snapshot).success).toBe(true)
  })
})

describe('withSnapshot', () => {
  it('drops the oldest snapshots over the limit', () => {
    const older = { ...snapshot, storyId: 'old', createdAt: '2026-12-01T00:00:00.000Z' }
    const kept = withSnapshot({ old: older }, snapshot, 1)
    expect(Object.keys(kept)).toEqual(['n1'])
  })

  it('replaces the snapshot of the same story', () => {
    const next = withSnapshot({ n1: snapshot }, { ...snapshot, priceUsd: 101 }, 5)
    expect(next.n1?.priceUsd).toBe(101)
  })
})

describe('sinceAlert', () => {
  it('computes the change of the same token from the price in the snapshot', () => {
    const feed = { asOf: LATER, items: [item({}, 103)] }
    const since = sinceAlert(snapshot, feed, 3)
    expect(since.price).toMatchObject({ fromUsd: 100, fromAt: READ_AT, toUsd: 103, toAt: LATER })
    expect(since.price?.changePct).toBeCloseTo(3, 9)
  })

  it('shows no change when the price was not read, or the token or its multiplier is not the same', () => {
    const feed = { asOf: LATER, items: [item({}, 103)] }
    expect(sinceAlert({ ...snapshot, priceUsd: null }, feed, 3).price).toBeNull()
    expect(sinceAlert({ ...snapshot, mint: OTHER_MINT }, feed, 3).price).toBeNull()
    expect(sinceAlert({ ...snapshot, multiplier: 2 }, feed, 3).price).toBeNull()
  })

  it('shows no change when the feed was not read after the snapshot', () => {
    expect(sinceAlert(snapshot, { asOf: READ_AT, items: [item({}, 103)] }, 3).price).toBeNull()
  })

  it('lists the stories that the feed did not have, newest first, and counts the rest', () => {
    const items = [
      item({}, 103),
      item({ id: 'n0' }),
      item({ id: 'a', title: 'A', publishedAt: '2026-12-14T01:00:00.000Z' }),
      item({ id: 'b', title: 'B', publishedAt: '2026-12-14T03:00:00.000Z' }),
      item({ id: 'c', title: 'C', publishedAt: '2026-12-14T02:00:00.000Z' }),
      item({ id: 'd', title: 'D', publishedAt: '2026-12-14T04:00:00.000Z' }),
      item({ id: 'z', ticker: 'AAPL', publishedAt: '2026-12-14T05:00:00.000Z' }),
    ]
    const since = sinceAlert(snapshot, { asOf: LATER, items }, 3)
    expect(since.stories.map((story) => story.id)).toEqual(['d', 'b', 'c'])
    expect(since.moreStories).toBe(1)
  })

  it('labels a story that is older than the alert but reached the feed after it', () => {
    const early = item({ id: 'e', publishedAt: '2026-12-13T22:40:00.000Z' })
    const since = sinceAlert(snapshot, { asOf: LATER, items: [item({}, 103), early] }, 3)
    expect(since.stories).toMatchObject([{ id: 'e', addedLater: true }])
  })

  it('compares with the feed of the alert, not with the clock of the phone', () => {
    const skewed = { ...snapshot, createdAt: '2026-12-14T09:00:00.000Z' }
    const fresh = item({ id: 'g', publishedAt: '2026-12-14T01:00:00.000Z' })
    expect(sinceAlert(skewed, { asOf: LATER, items: [fresh] }, 3).stories).toMatchObject([
      { id: 'g', addedLater: false },
    ])
  })

  it('does not list a story from the future of the feed', () => {
    const ahead = item({ id: 'f', publishedAt: '2026-12-14T07:00:00.000Z' })
    expect(sinceAlert(snapshot, { asOf: LATER, items: [item({}, 103), ahead] }, 3).stories).toEqual([])
  })

  it('is a real empty answer when nothing came in', () => {
    const since = sinceAlert(snapshot, { asOf: LATER, items: [item({}, 100)] }, 3)
    expect(since).toMatchObject({ stories: [], moreStories: 0, price: { changePct: 0 } })
  })
})
