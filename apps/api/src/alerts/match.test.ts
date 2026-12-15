import type { NewsItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { address } from '../../test-support/helpers'
import { dropSymbolCollisions, type HeldToken, matchAlerts } from './match'

const SOL = address(1)
const OTHER_SOL = address(2)
const JUP = address(3)

const held: HeldToken[] = [
  { mint: SOL, symbol: 'SOL' },
  { mint: JUP, symbol: 'JUP' },
]

const SINCE = new Date('2026-12-08T10:00:00.000Z')

const MIN_IMPORTANCE = 40

function news(id: string, mint: string | null, publishedAt: string, changePct = 3.2, importance = 50): NewsItem {
  return {
    id,
    title: `title ${id}`,
    summary: null,
    url: null,
    source: null,
    coins: ['SOL'],
    importance,
    publishedAt,
    reaction: mint === null ? null : { mint, priceAtPublishUsd: 100, priceNowUsd: 103.2, changePct },
  }
}

describe('matchAlerts', () => {
  it('keeps items after `since` and leaves out the item published at that very time', () => {
    const alerts = matchAlerts(
      [news('a', SOL, '2026-12-08T10:00:00.000Z'), news('b', SOL, '2026-12-08T10:00:01.000Z')],
      held,
      SINCE,
      MIN_IMPORTANCE,
    )
    expect(alerts.map((alert) => alert.id)).toEqual(['b'])
  })

  it('names the token by the mint of the reaction, so a symbol shared by two tokens does not match', () => {
    const alerts = matchAlerts([news('a', OTHER_SOL, '2026-12-08T11:00:00.000Z')], held, SINCE, MIN_IMPORTANCE)
    expect(alerts).toEqual([])
  })

  it('carries the symbol of the held token and the price move', () => {
    const [alert] = matchAlerts([news('a', JUP, '2026-12-08T11:00:00.000Z', -4.5)], held, SINCE, MIN_IMPORTANCE)
    expect(alert).toMatchObject({ id: 'a', mint: JUP, symbol: 'JUP', title: 'title a', changePct: -4.5 })
  })

  it('leaves out an item without a price reaction', () => {
    expect(matchAlerts([news('a', null, '2026-12-08T11:00:00.000Z')], held, SINCE, MIN_IMPORTANCE)).toEqual([])
  })

  it('returns a news id once, even when the feed lists it twice', () => {
    const first = news('a', SOL, '2026-12-08T11:00:00.000Z', 1)
    const again = news('a', JUP, '2026-12-08T11:00:00.000Z', 9)
    const alerts = matchAlerts([first, again], held, SINCE, MIN_IMPORTANCE)
    expect(alerts).toHaveLength(1)
    expect(alerts[0]?.mint).toBe(SOL)
  })

  it('orders alerts newest first', () => {
    const alerts = matchAlerts(
      [news('old', SOL, '2026-12-08T11:00:00.000Z'), news('new', JUP, '2026-12-08T12:00:00.000Z')],
      held,
      SINCE,
      MIN_IMPORTANCE,
    )
    expect(alerts.map((alert) => alert.id)).toEqual(['new', 'old'])
  })

  it('returns nothing for a wallet that holds nothing', () => {
    expect(matchAlerts([news('a', SOL, '2026-12-08T11:00:00.000Z')], [], SINCE, MIN_IMPORTANCE)).toEqual([])
  })

  it('leaves out news below the minimum importance and keeps news at it', () => {
    const alerts = matchAlerts(
      [news('low', SOL, '2026-12-08T11:00:00.000Z', 1, 39), news('edge', SOL, '2026-12-08T11:00:00.000Z', 1, 40)],
      held,
      SINCE,
      MIN_IMPORTANCE,
    )
    expect(alerts.map((alert) => alert.id)).toEqual(['edge'])
  })
})

describe('dropSymbolCollisions', () => {
  it('keeps the first token of a symbol, so a spam token does not take the news of the real one', () => {
    const spam = { mint: OTHER_SOL, symbol: 'sol' }
    expect(dropSymbolCollisions([held[0] as HeldToken, spam, held[1] as HeldToken])).toEqual(held)
  })

  it('keeps tokens with different symbols', () => {
    expect(dropSymbolCollisions(held)).toEqual(held)
  })
})
