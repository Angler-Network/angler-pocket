import type { AfterHoursItem, EarningsEvent } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { toEarningsNotification, watchedTickers } from './earnings-night'

const MINT = 'So11111111111111111111111111111111111111112'

const event = (overrides: Partial<EarningsEvent> = {}): EarningsEvent => ({
  ticker: 'NVDA',
  company: 'NVIDIA',
  releasedAt: '2026-12-08T21:20:00.000Z',
  endsAt: '2026-12-09T14:30:00.000Z',
  filingUrl: 'https://www.sec.gov/example',
  token: {
    mint: MINT,
    symbol: 'NVDAx',
    name: 'NVIDIA xStock',
    issuer: 'x',
    logoUrl: null,
    priceUsd: 182.4,
    rawPriceUsd: null,
    multiplier: 1,
    multiplierSource: 'none',
    liquidityUsd: 1,
  },
  priceAtReleaseUsd: 180,
  moveSinceReleasePct: 1.33,
  ...overrides,
})
const news = { id: 'n1', title: 'Nvidia raises its outlook' } as AfterHoursItem

describe('toEarningsNotification', () => {
  // What the user reads in the shade: the price on Solana, the move since the release, the latest news, and where a tap goes.
  it.each([
    [
      'price, move and news',
      event(),
      news,
      '$182.40 on Solana · +1.33% since the release\nNvidia raises its outlook',
      'n1',
    ],
    [
      'a stock whose price was divided by a multiplier',
      event({ token: { ...event().token, multiplier: 8 } }),
      null,
      '$182.40 (x8 adj.) on Solana · +1.33% since the release',
      undefined,
    ],
    ['no news yet', event(), null, '$182.40 on Solana · +1.33% since the release', undefined],
    [
      'the price history does not reach the release',
      event({ moveSinceReleasePct: null }),
      news,
      '$182.40 on Solana\nNvidia raises its outlook',
      'n1',
    ],
    [
      'no price',
      event({ token: { ...event().token, priceUsd: null }, moveSinceReleasePct: null }),
      null,
      'No price yet on Solana',
      undefined,
    ],
  ])('%s', (_name, input, latest, body, storyId) => {
    const content = toEarningsNotification(input, latest)
    expect(content.title).toBe('NVDA reported while Wall Street is closed')
    expect(content.body).toBe(body)
    expect(content.data).toEqual({ ticker: 'NVDA', mint: MINT, ...(storyId === undefined ? {} : { storyId }) })
  })
})

describe('watchedTickers', () => {
  const items = [
    { ticker: 'AMD', token: { mint: MINT } },
    { ticker: 'NVDA', token: { mint: 'other' } },
  ] as AfterHoursItem[]
  const running = { INTC: { releasedAt: '', endsAt: '', mint: 'held-no-news', dismissed: false } }

  it('adds the held tokens that the feed knows and the running nights of held tokens to the followed ones, once, up to the limit', () => {
    const held = new Set([MINT, 'held-no-news'])
    expect(watchedTickers(['NVDA', 'AAPL'], items, held, running, 10)).toEqual(['NVDA', 'AAPL', 'AMD', 'INTC'])
    expect(watchedTickers(['NVDA', 'AAPL'], items, held, running, 2)).toEqual(['NVDA', 'AAPL'])
  })

  it('does not keep watching a running night for a token that is no longer held', () => {
    expect(watchedTickers([], [], new Set(), running, 10)).toEqual([])
  })
})
