import { describe, expect, it } from 'vitest'

import { afterHoursFeedSchema } from './after-hours'

const item = {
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
    coingeckoId: 'nvidia-xstock',
    symbol: 'NVDAx',
    name: 'NVIDIA xStock',
    issuer: 'xstocks-ecosystem',
    logoUrl: null,
    priceUsd: null,
    liquidityUsd: null,
  },
  moveSinceClosePct: 1.2,
  moveSincePublishPct: null,
}

describe('afterHoursFeedSchema', () => {
  it('accepts a closed-market item with unknown price and liquidity', () => {
    const feed = { items: [item], asOf: '2026-12-06T10:00:00.000Z', nextCursor: null }
    expect(afterHoursFeedSchema.safeParse(feed).success).toBe(true)
  })

  it('refuses a token without a Solana mint', () => {
    const feed = {
      items: [{ ...item, token: { ...item.token, mint: 'NVDA' } }],
      asOf: item.publishedAt,
      nextCursor: null,
    }
    expect(afterHoursFeedSchema.safeParse(feed).success).toBe(false)
  })
})
