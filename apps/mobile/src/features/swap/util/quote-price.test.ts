import type { SwapQuote, SwapSide } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { describeQuotePrice, pricePerShare } from './quote-price'

const MINT = 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp'
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const WARN_GAP = 1

function buyQuote(receiveAmount: number, priceImpactPct: number, highPriceImpact = false): SwapQuote {
  return {
    spendMint: USDC,
    receiveMint: MINT,
    spendAmount: 10,
    receiveAmount,
    minReceiveAmount: receiveAmount,
    slippageBps: 50,
    priceImpactPct,
    highPriceImpact,
    route: ['Raydium'],
  }
}

function describe_(
  quote: SwapQuote,
  shownPriceUsd: number | null,
  symbol: string,
  side: SwapSide = 'buy',
  marketOpen = false,
) {
  return describeQuotePrice({ marketOpen, quote, shownPriceUsd, side, symbol, warnGapPct: WARN_GAP })
}

describe('describeQuotePrice, quotes of 11 December 2026', () => {
  it('warns that the AVGOx quote costs 2.0% more than the screen price, and says it is not the size of the trade', () => {
    // The screen showed $345.12; 10 USDC bought 0.0284 AVGOx, $352.11 a share, with a reported impact of 0.36%.
    const result = describe_(buyQuote(10 / 352.11, 0.36), 345.12, 'AVGOx')
    expect(result?.priceLine).toBe('1 AVGOx = $352.11 · 2.0% above the pool price')
    expect(result?.gapWarning).toBe(
      'You pay 2.0% more than the price shown. Spreads are wider while the market is closed.',
    )
    expect(result?.impactWarning).toBeNull()
  })

  it('shows the NVDAx price and no warning when the quote is next to the screen price', () => {
    const result = describe_(buyQuote(10 / 127.88, 0.05), 127.82, 'NVDAx')
    expect(result?.priceLine).toBe('1 NVDAx = $127.88 · 0.05% above the pool price')
    expect(result?.gapWarning).toBeNull()
    expect(result?.impactWarning).toBeNull()
  })
})

describe('describeQuotePrice', () => {
  it('does not give the market-closed reason while the market is open', () => {
    const result = describe_(buyQuote(10 / 352.11, 0.36), 345.12, 'AVGOx', 'buy', true)
    expect(result?.gapWarning).toBe('You pay 2.0% more than the price shown.')
  })

  it('reads a sell the other way round: a price above the screen price is good news', () => {
    const sell: SwapQuote = {
      ...buyQuote(0, 0.1),
      spendMint: MINT,
      receiveMint: USDC,
      spendAmount: 0.02,
      receiveAmount: 7.04,
    }
    expect(pricePerShare(sell, 'sell')).toBeCloseTo(352, 6)
    const above = describe_(sell, 345.12, 'AVGOx', 'sell')
    expect(above?.priceLine).toBe('1 AVGOx = $352.00 · 2.0% above the pool price')
    expect(above?.gapWarning).toBeNull()
    const below = describe_(sell, 360, 'AVGOx', 'sell')
    expect(below?.gapWarning).toBe(
      'You get 2.2% less than the price shown. Spreads are wider while the market is closed.',
    )
  })

  it('says "at the pool price" for a recorded quote that sits on the price shown', () => {
    expect(describe_(buyQuote(10 / 127.82, 0), 127.82, 'NVDAx')?.priceLine).toBe(
      '1 NVDAx = $127.82 · at the pool price',
    )
  })

  it('shows the price without a gap when the feed has no price', () => {
    expect(describe_(buyQuote(10 / 127.88, 0.05), null, 'NVDAx')?.priceLine).toBe('1 NVDAx = $127.88')
  })

  it('has no price for a quote that gives nothing', () => {
    expect(describe_(buyQuote(0, 0), 127.82, 'NVDAx')).toBeNull()
  })

  // Advice to buy less is true only when the cost grows with the amount: the impact must account for the whole gap.
  it.each([
    { name: 'a high impact that is the whole gap', impact: 3, shown: 345.12, receive: 10 / 355, advice: true },
    {
      name: 'a high impact next to a bigger gap (a spread, as on the 1.12% quote)',
      impact: 1.12,
      shown: 345.12,
      receive: 10 / 352.11,
      advice: false,
    },
    {
      name: 'a high impact on a quote at the screen price',
      impact: 1.5,
      shown: 352.11,
      receive: 10 / 352.11,
      advice: true,
    },
  ])('$name: the advice is shown $advice', ({ advice, impact, receive, shown }) => {
    const result = describe_(buyQuote(receive, impact, true), shown, 'AVGOx')
    expect(result?.impactWarning).toContain(`moves the price by ${impact.toFixed(2)}%`)
    expect(result?.impactWarning?.includes('A smaller amount costs less.')).toBe(advice)
  })
})
