import { describe, expect, it, vi } from 'vitest'

import { testConfig } from '../testing'
import { UpstreamError } from '../upstream'
import type { JupiterClient, JupiterQuote } from './jupiter'
import { SwapRefused } from './refused'
import { createSwapService } from './service'

const USDC = testConfig.swap.quoteMint
const STOCK = 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp'
const TAKER = '11111111111111111111111111111111'
const NOW = Date.parse('2026-12-08T12:00:00.000Z')

const decimals: Record<string, number> = { [USDC]: 6, [STOCK]: 8 }

function quoteOf(overrides: Partial<JupiterQuote> = {}): JupiterQuote {
  return {
    inputMint: USDC,
    outputMint: STOCK,
    inAmount: '10000000',
    outAmount: '7000000',
    otherAmountThreshold: '6965000',
    slippageBps: 50,
    priceImpactPct: '0.0035',
    contextSlot: 99,
    routePlan: [
      { swapInfo: { label: 'Raydium' } },
      { swapInfo: { label: 'Meteora' } },
      { swapInfo: { label: 'Raydium' } },
    ],
    ...overrides,
  }
}

function serviceWith(jupiter: Partial<JupiterClient>) {
  return createSwapService({
    jupiter: {
      getQuote: vi.fn(() => Promise.resolve(quoteOf())),
      buildSwap: vi.fn(() => Promise.resolve('AQID')),
      ...jupiter,
    },
    decimalsOf: (mint) => Promise.resolve(decimals[mint] ?? 0),
    settings: testConfig.swap,
    now: () => NOW,
  })
}

describe('swap service', () => {
  it('quotes a buy: the amount in USDC, the stock out, the numbers in whole units', async () => {
    const getQuote = vi.fn(() => Promise.resolve(quoteOf()))
    const response = await serviceWith({ getQuote })({ taker: TAKER, mint: STOCK, side: 'buy', amount: '10' })
    expect(getQuote).toHaveBeenCalledWith({ inputMint: USDC, outputMint: STOCK, amount: 10_000_000n, slippageBps: 50 })
    expect(response.quote.priceImpactPct).toBeCloseTo(0.35)
    expect({ ...response, quote: { ...response.quote, priceImpactPct: 0 } }).toEqual({
      quote: {
        spendMint: USDC,
        receiveMint: STOCK,
        spendAmount: 10,
        receiveAmount: 0.07,
        minReceiveAmount: 0.06965,
        slippageBps: 50,
        priceImpactPct: 0,
        route: ['Raydium', 'Meteora'],
      },
      transaction: 'AQID',
      expiresAt: '2026-12-08T12:00:30.000Z',
      minContextSlot: 99,
    })
  })

  it('quotes a sell with the decimals of the stock token', async () => {
    const getQuote = vi.fn(() =>
      Promise.resolve(quoteOf({ inputMint: STOCK, outputMint: USDC, inAmount: '150000000', outAmount: '210000000' })),
    )
    const response = await serviceWith({ getQuote })({ taker: TAKER, mint: STOCK, side: 'sell', amount: '1.5' })
    expect(getQuote).toHaveBeenCalledWith({ inputMint: STOCK, outputMint: USDC, amount: 150_000_000n, slippageBps: 50 })
    expect(response.quote.receiveAmount).toBe(210)
  })

  it('refuses an amount that is zero, has too many decimals, or swaps the quote token for itself', async () => {
    const swap = serviceWith({})
    await expect(swap({ taker: TAKER, mint: STOCK, side: 'buy', amount: '0' })).rejects.toThrow(SwapRefused)
    await expect(swap({ taker: TAKER, mint: STOCK, side: 'buy', amount: '0.0000001' })).rejects.toThrow(SwapRefused)
    await expect(swap({ taker: TAKER, mint: USDC, side: 'buy', amount: '1' })).rejects.toThrow(SwapRefused)
  })

  it('refuses a price impact above the limit, and builds nothing', async () => {
    const buildSwap = vi.fn(() => Promise.resolve('AQID'))
    const swap = serviceWith({ getQuote: () => Promise.resolve(quoteOf({ priceImpactPct: '0.051' })), buildSwap })
    await expect(swap({ taker: TAKER, mint: STOCK, side: 'buy', amount: '10' })).rejects.toMatchObject({
      code: 'price_impact_too_high',
    })
    expect(buildSwap).not.toHaveBeenCalled()
  })

  it('reads a 400 of Jupiter as no route, and any other failure stays an outage', async () => {
    const noRoute = serviceWith({ getQuote: () => Promise.reject(new UpstreamError('jupiter', 'no route', 400)) })
    await expect(noRoute({ taker: TAKER, mint: STOCK, side: 'buy', amount: '10' })).rejects.toMatchObject({
      code: 'no_route',
    })
    const down = serviceWith({ getQuote: () => Promise.reject(new UpstreamError('jupiter', 'down', 503)) })
    await expect(down({ taker: TAKER, mint: STOCK, side: 'buy', amount: '10' })).rejects.toBeInstanceOf(UpstreamError)
  })

  it('does not hand out a transaction for a different swap than asked', async () => {
    const swap = serviceWith({ getQuote: () => Promise.resolve(quoteOf({ inAmount: '99' })) })
    await expect(swap({ taker: TAKER, mint: STOCK, side: 'buy', amount: '10' })).rejects.toThrow(/different swap/)
  })
})
