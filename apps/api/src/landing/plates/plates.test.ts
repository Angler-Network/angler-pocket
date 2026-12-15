import { describe, expect, it } from 'vitest'

import { testConfig } from '../../../test-support/helpers'
import { toLandingMarket } from '../landing-market'
import { NO_PLATES, type Plates, toPlates } from './plates'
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
      alert: { ticker: 'NVDA', headline: 'Nvidia <b>beats</b>', movePct: 1.43, since: 'close' },
    }
    const html = platesHtml(plates, clock)
    expect(html.alert).toContain('NVDA +1.43% since Fri close')
    expect(html.alert).toContain('Nvidia &#60;b&#62;beats&#60;/b&#62;')
    expect(html.alert).toContain('opens Mon 9:30 AM ET')
    expect(html.quote).toContain('0.0778 NVDAx')
    expect(html.quote).toContain('Solana pool +0.07% against all venues')
    expect(html.board).toContain('54 stocks on Solana')
    // The header of the app since v0.2.3: a status pill and the next bell with its countdown, no moon.
    expect(html.board).toContain('<span class="pp-pill"><i aria-hidden="true"></i>Closed</span>')
    expect(html.board).toContain('opens in 1d 5h · Mon 9:30 AM ET')
    expect(html.board).not.toContain('pp-moon')
  })

  // A story about the quote stock with a near-zero move since the close must not lead the phone: the top pick does, with
  // the move it was picked by.
  it('shows the top pick of the alert cards, titled with the move it was picked by', () => {
    const story = (ticker: string, title: string, sinceClose: number, sinceNews: number) => ({
      ticker,
      title,
      source: 'Wire',
      publishedAt: '2026-12-12T09:00:00Z',
      market,
      moveSinceLastClosePct: sinceClose,
      moveSincePublishPct: sinceNews,
    })
    const read = (items: ReturnType<typeof story>[]) =>
      toLandingMarket(null, { items } as unknown as Parameters<typeof toLandingMarket>[1], testConfig.landing)
    const small = read([
      story('NVDA', 'Nvidia B300 prices jump on the black market', 0.02, 0.3),
      story('MSFT', 'Microsoft calls for AI limits', 0.02, -6.48),
    ])
    expect(small.alerts[0]?.headline).toBe('Microsoft calls for AI limits')
    const phone = platesHtml(small.plates, clock).alert
    expect(phone).toContain('MSFT \u22126.48% since the news')
    expect(phone).toContain('Microsoft calls for AI limits')
    expect(phone).not.toContain('0.02%')
    expect(phone).not.toContain('B300')

    const large = read([story('NVDA', 'Nvidia beats', 2.5, 0.1)])
    expect(platesHtml(large.plates, clock).alert).toContain('NVDA +2.50% since Fri close')

    const none = read([story('NVDA', 'Nvidia B300 prices jump on the black market', 0.02, 0.3)])
    const quiet = platesHtml(none.plates, clock).alert
    expect(quiet).toContain('NVDA news')
    expect(quiet).not.toContain('%')
  })

  // The alert phone and the quote phone follow each other on the page: they must show one stock.
  it('quotes the stock of the alert, not the configured ticker', () => {
    const entry = (ticker: string) => ({
      ticker,
      company: ticker,
      logoUrl: null,
      token: { symbol: `${ticker.toLowerCase()}x`, logoUrl: null, priceUsd: 100 },
      moveSinceLastClosePct: 1,
      series: [],
      allVenues: null,
    })
    const board = { items: [entry('NVDA'), entry('AVGO')] } as unknown as Parameters<typeof toPlates>[0]
    const story = (ticker: string) =>
      ({ item: { ticker, title: `${ticker} news` }, movePct: 2, since: 'close' }) as unknown as Parameters<
        typeof toPlates
      >[2][number]
    const limits = { plateRows: 5, quoteTicker: 'NVDA' }

    const avgo = toPlates(board, market, [story('AVGO'), story('NVDA')], limits)
    expect(avgo.alert?.ticker).toBe('AVGO')
    expect(avgo.quote?.ticker).toBe('AVGO')

    // A story whose stock is not on the board cannot lead: the quote could not show it.
    const offBoard = toPlates(board, market, [story('ZZZZ'), story('AVGO')], limits)
    expect(offBoard.alert?.ticker).toBe('AVGO')
    expect(offBoard.quote?.ticker).toBe('AVGO')

    const none = toPlates(board, market, [], limits)
    expect(none.alert).toBeNull()
    expect(none.quote?.ticker).toBe('NVDA')
  })

  // With nothing read, the phones still draw: dashes for prices, never NaN or "undefined".
  it('falls back cleanly when the board and the feed are missing', () => {
    const html = Object.values(platesHtml(NO_PLATES, clock)).join('')
    expect(html).not.toMatch(/NaN|undefined|null/)
    expect(html).toContain('—')
  })
})
