import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { explainPrice } from './price-explainer'

const token = {
  multiplier: 1.0028,
  liquidityUsd: 2_340_000,
  priceUsd: 129.52,
  rawPriceUsd: 129.89,
} as AfterHoursItem['token']
const item = { token, allVenues: { priceUsd: 129.6, poolGapPct: -0.06, gapNoted: false } }
const ET = 'America/New_York'
const FEED = '2026-12-12T01:00:00.000Z'

describe('explainPrice', () => {
  it('explains the price in the header, not the one of the feed item', () => {
    const { rows } = explainPrice(item, { priceUsd: 128.28, time: Date.parse('2026-12-12T01:00:00Z') / 1000 }, FEED, ET)
    expect(rows.find((row) => row.label === 'Pool price ÷ multiplier')?.value).toBe('$128.64 ÷ 1.0028 = $128.28')
    expect(rows.find((row) => row.label === 'Price shown, as of')?.value).toBe('Fri, Dec 11, 8:00 PM EST')
  })

  it.each([
    ['the price is from the moment of the feed', Date.parse('2026-12-12T01:02:00Z') / 1000, null],
    [
      'the feed is older than the price',
      Date.parse('2026-12-12T03:00:00Z') / 1000,
      'The liquidity and the gap to all venues are from Fri, Dec 11, 8:00 PM EST.',
    ],
  ])('notes the time of the feed only when %s', (_name, time, note) => {
    expect(explainPrice(item, { priceUsd: 128.28, time }, FEED, ET).feedNote).toBe(note)
  })

  it('leaves the multiplier out of a token that is not scaled', () => {
    const plain = { ...item, token: { ...token, multiplier: 1 } }
    const { rows } = explainPrice(plain, { priceUsd: 128.28, time: null }, FEED, ET)
    expect(rows.map((row) => row.label)).not.toContain('Pool price ÷ multiplier')
  })
})
