import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { matchAfterHoursAlerts, toAfterHoursNotification } from './after-hours-alert'

const MINT = 'So11111111111111111111111111111111111111112'
const OTHER_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const SINCE = new Date('2026-12-06T10:00:00.000Z')

function item(overrides: Partial<AfterHoursItem> = {}): AfterHoursItem {
  return {
    id: 'n1',
    title: 'Nvidia unveils a new chip',
    summary: null,
    url: null,
    source: null,
    publishedAt: '2026-12-06T12:00:00.000Z',
    ticker: 'NVDA',
    company: 'NVIDIA',
    closedAtPublish: true,
    market: {
      exchange: 'XNAS',
      isOpen: false,
      lastCloseAt: '2026-12-04T21:00:00.000Z',
      nextOpenAt: '2026-12-07T14:30:00.000Z',
    },
    token: {
      mint: MINT,
      symbol: 'NVDAx',
      name: 'NVIDIA xStock',
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
      priceUsd: null,
      rawPriceUsd: null,
      multiplier: 1,
      multiplierSource: 'none',
      liquidityUsd: null,
    },
    closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
    priceAtLastCloseUsd: 100,
    moveSinceLastClosePct: 1.2,
    moveSinceClosePct: 0.9,
    moveSincePublishPct: 0.4,
    thinLiquidity: false,
    ...overrides,
  }
}

const nobody = { followed: new Set<string>(), heldMints: new Set<string>() }
const none = new Set<string>()

describe('matchAfterHoursAlerts', () => {
  it('alerts for a followed ticker and for a held token, and for nothing else', () => {
    const items = [item(), item({ id: 'n2', ticker: 'AAPL', token: { ...item().token, mint: OTHER_MINT } })]
    expect(
      matchAfterHoursAlerts(items, { ...nobody, followed: new Set(['NVDA']) }, none, SINCE).map((i) => i.id),
    ).toEqual(['n1'])
    expect(
      matchAfterHoursAlerts(items, { ...nobody, heldMints: new Set([OTHER_MINT]) }, none, SINCE).map((i) => i.id),
    ).toEqual(['n2'])
    expect(matchAfterHoursAlerts(items, nobody, none, SINCE)).toEqual([])
  })

  it('skips news from while the market was open, old news and news that already alerted', () => {
    const watch = { ...nobody, followed: new Set(['NVDA']) }
    const items = [
      item({ id: 'open', closedAtPublish: false }),
      item({ id: 'old', publishedAt: '2026-12-06T09:59:59.000Z' }),
      item({ id: 'seen' }),
      item({ id: 'fresh' }),
    ]
    expect(matchAfterHoursAlerts(items, watch, new Set(['seen']), SINCE).map((i) => i.id)).toEqual(['fresh'])
  })

  it('lists the newest first', () => {
    const watch = { ...nobody, followed: new Set(['NVDA']) }
    const items = [
      item({ id: 'a', publishedAt: '2026-12-06T11:00:00.000Z' }),
      item({ id: 'b', publishedAt: '2026-12-06T13:00:00.000Z' }),
    ]
    expect(matchAfterHoursAlerts(items, watch, none, SINCE).map((i) => i.id)).toEqual(['b', 'a'])
  })
})

describe('toAfterHoursNotification', () => {
  // The title is the number the user reads first: the move since the last close, as on the card, else since the article.
  it.each([
    [{}, 'NVDA +1.20% on Solana'],
    [{ moveSinceLastClosePct: null }, 'NVDA +0.40% on Solana'],
    [{ moveSinceLastClosePct: null, moveSincePublishPct: null }, 'NVDA news, market closed'],
  ])('%j gives the title %s', (overrides, title) => {
    const content = toAfterHoursNotification(item(overrides))
    expect(content.title).toBe(title)
    expect(content.data).toEqual({ storyId: 'n1', mint: MINT })
  })
})
