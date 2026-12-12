import type { Board, BoardEntry, Stock } from '@angler-pocket/shared'

import { COINGECKO_ATTRIBUTION } from './attribution'

const market: Board['market'] = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-11T21:00:00.000Z',
  lastOpenAt: '2026-12-11T14:30:00.000Z',
  nextOpenAt: '2026-12-14T14:30:00.000Z',
  nextCloseAt: '2026-12-14T21:00:00.000Z',
}

const entry: BoardEntry = {
  ticker: 'NVDA',
  company: 'NVIDIA',
  logoUrl: null,
  token: {
    mint: '11111111111111111111111111111111',
    symbol: 'NVDAx',
    name: 'NVIDIA xStock',
    issuer: 'xstocks-ecosystem',
    logoUrl: null,
    priceUsd: 131.2,
    rawPriceUsd: 131.2,
    multiplier: 1,
    multiplierSource: 'none',
    liquidityUsd: 850_000,
  },
  priceAtLastCloseUsd: 134.5,
  moveSinceLastClosePct: -2.45,
  series: [134.5, 133.1, 132.4, 131.2],
  storiesSinceClose: 0,
  allVenues: null,
  deepPool: true,
}

const asOf = '2026-12-12T18:00:00.000Z'

/** A shortened answer, in the shape of the schema: a test parses both examples with their schemas. */
export const boardExample: Board = { items: [entry], market, asOf, deepPoolUsd: 250_000 }

export const stockExample: Stock = {
  stock: entry,
  stories: [],
  market,
  asOf,
  nextOpen: {
    status: 'market-open',
    estimate: null,
    inputs: null,
    lastOpen: { at: market.lastOpenAt, priceUsd: null },
    trackRecord: {
      ticker: { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null },
      all: { n: 0, hitRate: null, meanAbsErrorPct: null, inRangeRate: null },
    },
  },
  source: COINGECKO_ATTRIBUTION,
}
