import type { Alert } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { mintFromNotificationData, toNotificationContent, toSummaryContent } from './alert-notification'

const MINT = 'So11111111111111111111111111111111111111112'

const alert: Alert = {
  id: '1',
  mint: MINT,
  symbol: 'SOL',
  title: 'Listing announced',
  url: null,
  publishedAt: '2026-12-08T10:00:00.000Z',
  changePct: 3.2,
}

describe('toNotificationContent', () => {
  it('says in the title what the move is since, and gives the headline as the body', () => {
    expect(toNotificationContent(alert)).toEqual({
      title: 'SOL +3.20% since the news',
      body: 'Listing announced',
      data: { mint: MINT },
    })
  })

  it('signs a fall', () => {
    expect(toNotificationContent({ ...alert, changePct: -1.5 }).title).toBe('SOL −1.50% since the news')
  })
})

describe('mintFromNotificationData', () => {
  it('reads a valid mint and refuses anything else', () => {
    expect(mintFromNotificationData({ mint: MINT })).toBe(MINT)
    expect(mintFromNotificationData({ mint: 'nope' })).toBeNull()
    expect(mintFromNotificationData({})).toBeNull()
  })
})

describe('toSummaryContent', () => {
  it('counts the items beyond the cap', () => {
    expect(toSummaryContent(1).body).toBe('1 more item. Open the app to read it.')
    expect(toSummaryContent(4).body).toBe('4 more items. Open the app to read them.')
  })
})
