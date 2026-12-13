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
  })

  it('shows the NVDAx price and no warning when the quote is next to the screen price', () => {
    const result = describe_(buyQuote(10 / 127.88, 0.05), 127.82, 'NVDAx')
    expect(result?.priceLine).toBe('1 NVDAx = $127.88 · 0.05% above the pool price')
    expect(result?.gapWarning).toBeNull()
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

  // The FWDI quote of 12 December 2026: the router reported a 2.71% impact, and the user paid 0.33% less than the pool price.
  it('shows no warning when the user pays less than the price shown, whatever the router reports', () => {
    const result = describe_(buyQuote(10 / 2.8, 2.71, true), 2.8093, 'FWDI')
    expect(result?.priceLine).toBe('1 FWDI = $2.80 · 0.33% below the pool price')
    expect(result?.gapWarning).toBeNull()
    // The cost is fine, but the router still says the amount moves the pool: that warns on its own.
    expect(result?.impactWarning).toBe('This amount moves the pool price by 2.7%. A smaller amount moves it less.')
  })

  it('warns about a high router impact on a quote at the screen price, and not about the cost', () => {
    const result = describe_(buyQuote(10 / 352.11, 1.5, true), 352.11, 'AVGOx')
    expect(result?.gapWarning).toBeNull()
    expect(result?.impactWarning).toBe('This amount moves the pool price by 1.5%. A smaller amount moves it less.')
  })

  it('does not warn about the impact twice when the gap warning already advises a smaller amount', () => {
    expect(describe_(buyQuote(10 / 355, 3, true), 345.12, 'AVGOx')?.impactWarning).toBeNull()
  })

  it('has no impact warning when the router reports no high impact', () => {
    expect(describe_(buyQuote(10 / 352.11, 1.5, false), 352.11, 'AVGOx')?.impactWarning).toBeNull()
  })

  // Advice to buy less is true only when the cost grows with the amount: the impact must account for the whole gap.
  it.each([
    { name: 'a high impact that is the whole gap', impact: 3, receive: 10 / 355, advice: true },
    { name: 'a high impact next to a bigger gap (a spread)', impact: 1.12, receive: 10 / 352.11, advice: false },
  ])('$name: the advice is shown $advice', ({ advice, impact, receive }) => {
    const result = describe_(buyQuote(receive, impact, true), 345.12, 'AVGOx')
    expect(result?.gapWarning).toContain('You pay')
    expect(result?.gapWarning?.includes('A smaller amount costs less.')).toBe(advice)
  })

  it('does not advise a smaller amount when the router reports no high impact', () => {
    const result = describe_(buyQuote(10 / 355, 3, false), 345.12, 'AVGOx')
    expect(result?.gapWarning).not.toContain('smaller amount')
  })
})
