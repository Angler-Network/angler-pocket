import { describe, expect, it } from 'vitest'

import { summarizeVenues } from './venues'

const row = (identifier: string, usd: number | null, flags: { stale?: boolean; anomaly?: boolean } = {}) => ({
  market: { name: identifier.toUpperCase(), identifier },
  converted_volume: { usd },
  is_stale: flags.stale ?? false,
  is_anomaly: flags.anomaly ?? false,
})

describe('the venues of a stock', () => {
  it('add the pairs of a venue, rank by volume, and leave out stale and anomalous quotes', () => {
    const venues = summarizeVenues([
      row('binance', 30),
      row('binance', 25),
      row('bitget', 40),
      row('kraken', 10),
      row('okx', 5),
      row('stale-dex', 900, { stale: true }),
      row('odd-dex', 900, { anomaly: true }),
      row('empty', null),
    ])
    expect(venues).toEqual({
      venueCount: 5,
      volume24hUsd: 110,
      top: [
        { name: 'BINANCE', volumeUsd: 55 },
        { name: 'BITGET', volumeUsd: 40 },
        { name: 'KRAKEN', volumeUsd: 10 },
      ],
    })
  })
})
