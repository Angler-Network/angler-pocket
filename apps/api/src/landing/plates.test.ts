import { describe, expect, it } from 'vitest'

import { testConfig } from '../testing'
import { NO_PLATES, type Plates } from './plates'
import { platesHtml } from './plates-html'

const clock = { ...testConfig.landing, nowIso: '2026-12-13T09:00:00.000Z' }
const market = {
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}

describe('the phone plates of the landing', () => {
  it('draws the live quote, move and headline on the clock of the exchange', () => {
    const plates: Plates = {
      market,
      stockCount: 54,
      rows: [{ ticker: 'NVDA', company: 'NVIDIA', logoUrl: null, priceUsd: 128.56, movePct: 0.43, series: [1, 2, 3] }],
      quote: {
        ticker: 'NVDA',
        company: 'NVIDIA',
        symbol: 'NVDAx',
        logoUrl: null,
        priceUsd: 128.56,
        movePct: 0.43,
        gapPct: 0.07,
      },
      alert: { ticker: 'NVDA', headline: 'Nvidia <b>beats</b>', movePct: 0.43 },
    }
    const html = platesHtml(plates, clock)
    expect(html.alert).toContain('NVDA +0.43% since Fri close')
    expect(html.alert).toContain('Nvidia &#60;b&#62;beats&#60;/b&#62;')
    expect(html.alert).toContain('opens Mon 9:30 AM ET')
    expect(html.quote).toContain('0.0778 NVDAx')
    expect(html.quote).toContain('Solana pool +0.07% against all venues')
    expect(html.board).toContain('54 stocks on Solana')
  })

  // With nothing read, the phones still draw: dashes for prices, never NaN or "undefined".
  it('falls back cleanly when the board and the feed are missing', () => {
    const html = Object.values(platesHtml(NO_PLATES, clock)).join('')
    expect(html).not.toMatch(/NaN|undefined|null/)
    expect(html).toContain('—')
  })
})
