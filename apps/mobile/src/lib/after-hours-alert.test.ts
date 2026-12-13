import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { matchAfterHoursAlerts, pickTestStory, toAfterHoursNotification } from './after-hours-alert'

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
      lastOpenAt: '2026-12-04T14:30:00.000Z',
      nextOpenAt: '2026-12-07T14:30:00.000Z',
      nextCloseAt: '2026-12-07T21:00:00.000Z',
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
    moveToOpenPct: null,
    moveSessionPct: null,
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

  it('skips news from before the last close, which the exchange has traded on, even if no alert saw it', () => {
    const watch = { ...nobody, followed: new Set(['NVDA']) }
    const items = [
      item({ id: 'before', publishedAt: '2026-12-04T20:59:00.000Z' }),
      item({ id: 'after', publishedAt: '2026-12-04T21:01:00.000Z' }),
    ]
    const longAgo = new Date('2026-12-03T00:00:00.000Z')
    expect(matchAfterHoursAlerts(items, watch, none, longAgo).map((i) => i.id)).toEqual(['after'])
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

describe('matchAfterHoursAlerts with the rule of a stock', () => {
  const watch = { ...nobody, followed: new Set(['NVDA']) }
  const ids = (items: AfterHoursItem[], extra: Partial<typeof watch> & Record<string, unknown>, since = SINCE) =>
    matchAfterHoursAlerts(items, { ...watch, ...extra }, none, since).map((i) => i.id)
  const move2 = { NVDA: { minMovePct: 2, minLiquidityUsd: null } }

  it('is unchanged for a stock with no rule', () => {
    expect(ids([item({ moveSinceLastClosePct: 0.01 })], { rules: { AAPL: move2.NVDA } })).toEqual(['n1'])
    expect(ids([item({ moveSinceLastClosePct: 0.01 })], {})).toEqual(['n1'])
  })

  it('holds an alert back until the move reaches the threshold, in either direction', () => {
    expect(ids([item({ moveSinceLastClosePct: 1.9 })], { rules: move2 })).toEqual([])
    expect(ids([item({ moveSinceLastClosePct: 3.1 })], { rules: move2 })).toEqual(['n1'])
    expect(ids([item({ moveSinceLastClosePct: -2.2 })], { rules: move2 })).toEqual(['n1'])
    expect(ids([item({ moveSinceLastClosePct: null })], { rules: move2 })).toEqual([])
  })

  it('holds an alert back below the liquidity floor', () => {
    const floor = { NVDA: { minMovePct: null, minLiquidityUsd: 1_000_000 } }
    const pool = (liquidityUsd: number | null) => item({ token: { ...item().token, liquidityUsd } })
    expect(ids([pool(500_000)], { rules: floor })).toEqual([])
    expect(ids([pool(null)], { rules: floor })).toEqual([])
    expect(ids([pool(2_000_000)], { rules: floor })).toEqual(['n1'])
  })

  // The move can cross the threshold in a later poll, after the overlap window has passed the story.
  it('keeps a story of a stock with a rule eligible after the poll window, but never from before alerts were turned on', () => {
    const story = item({ publishedAt: '2026-12-06T08:00:00.000Z', moveSinceLastClosePct: 3 })
    const notBefore = new Date('2026-12-06T07:00:00.000Z')
    expect(ids([story], { rules: move2, notBefore })).toEqual(['n1'])
    expect(ids([story], { rules: move2, notBefore: new Date('2026-12-06T09:00:00.000Z') })).toEqual([])
    expect(ids([story], {})).toEqual([])
  })
})

describe('toAfterHoursNotification', () => {
  const closedNow = Date.parse('2026-12-05T12:00:00.000Z')
  const openNow = Date.parse('2026-12-07T15:00:00.000Z')
  const exchangeClock = { timeZone: 'America/New_York', zoneLabel: 'ET' }
  const options = { exchangeClock, marketName: 'Wall Street', nowMs: closedNow, localZone: 'UTC' }

  // The title is the number the user reads first: the move since the last close, as on the card, else since the article.
  it.each([
    [{}, 'NVDA +1.20% since Fri close'],
    [{ moveSinceLastClosePct: -3.07 }, 'NVDA −3.07% since Fri close'],
    [{ moveSinceLastClosePct: null }, 'NVDA +0.40% since the article'],
    [{ moveSinceLastClosePct: null, moveSincePublishPct: null }, 'NVDA news'],
  ])('%j gives the title %s', (overrides, title) => {
    const content = toAfterHoursNotification(item(overrides), options)
    expect(content.title).toBe(title)
    expect(content.body).toBe('Nvidia unveils a new chip\nPublished 2026-12-06 12:00 UTC · seen 12:00 UTC')
    expect(content.data).toEqual({ storyId: 'n1', mint: MINT })
  })

  it('adds the reason of a rule as a third line of the body, and nothing without one', () => {
    const base = toAfterHoursNotification(item(), options)
    const reasoned = toAfterHoursNotification(item(), { ...options, reason: 'Moved +3.10%, your threshold 2%' })
    expect(reasoned.body).toBe(`${base.body}\nMoved +3.10%, your threshold 2%`)
    expect(base.body.split('\n')).toHaveLength(2)
  })

  // The market state is the one of the moment, not the one the story was written in.
  it.each([
    [
      'the market is closed',
      closedNow,
      false,
      'Wall Street closed · opens Mon 9:30 AM ET (2:30 PM UTC) · CoinGecko 12:00 UTC',
    ],
    ['the feed says open', closedNow, true, 'Market open · CoinGecko 12:00 UTC'],
    ['the open has passed since the feed was made', openNow, false, 'Market open · CoinGecko 15:00 UTC'],
  ])('says the market state when %s', (_name, nowMs, isOpen, subtitle) => {
    const market = { ...item().market, isOpen }
    expect(toAfterHoursNotification(item({ market }), { ...options, nowMs }).subtitle).toBe(subtitle)
  })

  // A phone east of New York is already on Saturday at the Friday close; the alert still names the day of the exchange.
  it('names the close and the open on the clock of the exchange, whatever the zone of the phone', () => {
    const market = {
      ...item().market,
      lastCloseAt: '2026-12-11T21:00:00.000Z',
      nextOpenAt: '2026-12-14T14:30:00.000Z',
    }
    const nowMs = Date.parse('2026-12-12T09:00:00.000Z')
    const istanbul = toAfterHoursNotification(item({ market }), { ...options, nowMs, localZone: 'Europe/Istanbul' })
    expect(istanbul.title).toBe('NVDA +1.20% since Fri close')
    expect(istanbul.subtitle).toBe('Wall Street closed · opens Mon 9:30 AM ET (5:30 PM GMT+3) · CoinGecko 09:00 UTC')
    const newYork = toAfterHoursNotification(item({ market }), { ...options, nowMs, localZone: 'America/New_York' })
    expect(newYork.subtitle).toBe('Wall Street closed · opens Mon 9:30 AM ET · CoinGecko 09:00 UTC')
  })

  it('puts "Test alert" in the sub-text of a test and leaves the title as it is', () => {
    const real = toAfterHoursNotification(item(), options)
    const test = toAfterHoursNotification(item(), { ...options, isTest: true })
    expect(test.title).toBe(real.title)
    expect(test.subtitle).toBe(`Test alert · ${real.subtitle}`)
  })
})

describe('pickTestStory', () => {
  const OTHER = { ...item().token, mint: OTHER_MINT }
  const items = [
    item({ id: 'big', ticker: 'AAPL', moveSinceLastClosePct: -5, token: OTHER }),
    item({ id: 'nvda-new', ticker: 'NVDA' }),
    item({ id: 'nvda-old', ticker: 'NVDA' }),
    item({ id: 'tsla', ticker: 'TSLA', moveSinceLastClosePct: 0.1, token: { ...item().token, mint: 'M3' } }),
  ]
  const none = new Set<string>()

  it.each([
    ['the newest story of the first followed stock that has one', ['MSFT', 'NVDA', 'TSLA'], none, 'nvda-new'],
    ['a followed stock before a held one', ['TSLA'], new Set([OTHER_MINT]), 'tsla'],
    ['a held stock when none is followed', [], new Set([OTHER_MINT]), 'big'],
    ['the biggest mover when nothing is followed or held', [], none, 'big'],
  ])('picks %s', (_name, followed, held, id) => {
    expect(pickTestStory(items, followed, held)?.id).toBe(id)
  })

  it('has no story for an empty feed', () => {
    expect(pickTestStory([], ['NVDA'], none)).toBeUndefined()
  })

  it('names news that came out since the close before an older story of the same stock', () => {
    // The fixture market closed on 4 December at 21:00 UTC; one story is from before it, one from after.
    const before = item({ id: 'before-close', publishedAt: '2026-12-04T12:00:00.000Z' })
    const after = item({ id: 'after-close', publishedAt: '2026-12-05T12:00:00.000Z' })
    expect(pickTestStory([before, after], ['NVDA'], none)?.id).toBe('after-close')
    expect(pickTestStory([before, after], [], new Set([MINT]))?.id).toBe('after-close')
  })
})
