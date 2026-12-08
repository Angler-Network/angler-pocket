import { describe, expect, it } from 'vitest'

import { afterHoursFeedSchema } from './after-hours'

const closedItem = {
  id: '1',
  title: 'Nvidia news on a Saturday',
  summary: null,
  url: 'https://example.com/a',
  source: null,
  publishedAt: '2026-12-05T15:00:00.000Z',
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
    mint: '11111111111111111111111111111111',
    symbol: 'NVDAx',
    name: 'NVIDIA xStock',
    issuer: 'xstocks-ecosystem',
    logoUrl: null,
    priceUsd: null,
    liquidityUsd: null,
  },
  closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
  moveSinceClosePct: null,
  moveSincePublishPct: null,
}

const openItem = {
  ...closedItem,
  id: '2',
  publishedAt: '2026-12-07T16:00:00.000Z',
  closedAtPublish: false,
  market: { ...closedItem.market, isOpen: true, nextOpenAt: '2026-12-08T14:30:00.000Z' },
  token: { ...closedItem.token, logoUrl: 'https://example.com/logo.png', priceUsd: 180.5, liquidityUsd: 250000 },
  moveSinceClosePct: 1.2,
  moveSincePublishPct: -0.4,
}

describe('afterHoursFeedSchema', () => {
  it('accepts a closed-market item with unknown prices and a fully priced open-market item', () => {
    const feed = { items: [closedItem, openItem], asOf: '2026-12-07T17:00:00.000Z' }
    expect(afterHoursFeedSchema.safeParse(feed).success).toBe(true)
  })

  it('requires asOf as an ISO instant, because demo mode computes the states at it', () => {
    expect(afterHoursFeedSchema.safeParse({ items: [] }).success).toBe(false)
    expect(afterHoursFeedSchema.safeParse({ items: [], asOf: 'Monday' }).success).toBe(false)
  })
})
