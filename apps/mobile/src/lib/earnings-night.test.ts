import type { AfterHoursItem, EarningsEvent } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { endedEarningsIds, toEarningsNotification, watchedTickers } from './earnings-night'

const MINT = 'So11111111111111111111111111111111111111112'
const PREFIX = 'earnings-'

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
    expect(content.title).toBe('NVDA reported after the close')
    expect(content.body).toBe(body)
    expect(content.data).toEqual({ ticker: 'NVDA', mint: MINT, ...(storyId === undefined ? {} : { storyId }) })
  })
})

describe('endedEarningsIds', () => {
  it('removes a notification whose event is over or no longer watched, and keeps the others', () => {
    const shown = [`${PREFIX}NVDA`, `${PREFIX}AMD`, `${PREFIX}INTC`, 'n1', 'alerts-summary']
    expect(endedEarningsIds(shown, ['NVDA'], ['INTC'], PREFIX)).toEqual([`${PREFIX}AMD`])
  })
})

describe('watchedTickers', () => {
  it('adds the tickers of the held tokens that the feed knows to the followed ones, once, up to the limit', () => {
    const items = [
      { ticker: 'AMD', token: { mint: MINT } },
      { ticker: 'NVDA', token: { mint: 'other' } },
    ] as AfterHoursItem[]
    expect(watchedTickers(['NVDA', 'AAPL'], items, new Set([MINT]), 10)).toEqual(['NVDA', 'AAPL', 'AMD'])
    expect(watchedTickers(['NVDA', 'AAPL'], items, new Set([MINT]), 2)).toEqual(['NVDA', 'AAPL'])
  })
})
