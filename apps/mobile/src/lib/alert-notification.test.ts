import type { Alert } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { mintFromNotificationData, toNotificationContent } from './alert-notification'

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
  it('puts the symbol and the move in the title and the news title in the body', () => {
    expect(toNotificationContent(alert)).toEqual({
      title: 'SOL +3.20%',
      body: 'since: Listing announced',
      data: { mint: MINT },
    })
  })

  it('signs a fall', () => {
    expect(toNotificationContent({ ...alert, changePct: -1.5 }).title).toBe('SOL -1.50%')
  })
})

describe('mintFromNotificationData', () => {
  it('reads a valid mint and refuses anything else', () => {
    expect(mintFromNotificationData({ mint: MINT })).toBe(MINT)
    expect(mintFromNotificationData({ mint: 'nope' })).toBeNull()
    expect(mintFromNotificationData({})).toBeNull()
  })
})
