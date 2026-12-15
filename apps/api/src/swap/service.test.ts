import type { UnreliableReason } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { testConfig } from '../../test-support/helpers'
import type { JupiterClient, JupiterOrder } from './jupiter'
import type { Assessment } from '../stock-guard/guard'
import { SwapRefused } from './refused'
import { createSwapService } from './service'
import { fakeChain, orderTransaction, readTransaction, TAKER } from '../../test-support/swap-transactions'

const USDC = testConfig.swap.quoteMint
const STOCK = 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp'

const mints: Record<string, { decimals: number; multiplier: string }> = {
  [USDC]: { decimals: 6, multiplier: '1' },
  [STOCK]: { decimals: 8, multiplier: '1' },
}

function orderOf(overrides: Partial<JupiterOrder> = {}): JupiterOrder {
  return {
    router: 'metis',
    inputMint: USDC,
    outputMint: STOCK,
    inAmount: '10000000',
    outAmount: '7000000',
    otherAmountThreshold: '6965000',
    slippageBps: 50,
    priceImpactPct: '0.0035',
    routePlan: [
      { swapInfo: { label: 'Raydium' } },
      { swapInfo: { label: 'Meteora' } },
      { swapInfo: { label: 'Raydium' } },
    ],
    transaction: orderTransaction(),
    ...overrides,
  }
}

const assessmentOf = (unreliable: [string, UnreliableReason][] = [], unreadable: string[] = []): Assessment => ({
  unreliable: new Map(unreliable),
  unreadable: new Set(unreadable),
  references: new Map(),
  referenceFailed: false,
})
const reliable = { assess: () => Promise.resolve(assessmentOf()) }

function serviceWith(jupiter: Partial<JupiterClient>, chain = fakeChain().chain, guard = reliable) {
  return createSwapService({
    chain,
    jupiter: { getOrder: vi.fn(() => Promise.resolve(orderOf())), ...jupiter },
    readMint: (mint) => Promise.resolve(mints[mint] ?? { decimals: 0, multiplier: '1' }),
    settings: testConfig.swap,
    stockMints: { has: (mint) => Promise.resolve(mint === STOCK) },
    guard,
  })
}

const buy = { taker: TAKER, mint: STOCK, side: 'buy', amount: '10' } as const

describe('swap service', () => {
  it('quotes a buy: the amount in USDC, the stock out, the numbers in whole units, the transaction fit for the wallet', async () => {
    const getOrder = vi.fn(() => Promise.resolve(orderOf()))
    const response = await serviceWith({ getOrder })(buy)
    expect(getOrder).toHaveBeenCalledWith({
      inputMint: USDC,
      outputMint: STOCK,
      amount: 10_000_000n,
      slippageBps: 50,
      taker: TAKER,
    })
    expect(response.quote.priceImpactPct).toBeCloseTo(0.35)
    expect({ ...response, quote: { ...response.quote, priceImpactPct: 0 }, transaction: '' }).toEqual({
      quote: {
        spendMint: USDC,
        receiveMint: STOCK,
        spendAmount: 10,
        receiveAmount: 0.07,
        minReceiveAmount: 0.06965,
        slippageBps: 50,
        priceImpactPct: 0,
        highPriceImpact: false,
        route: ['Raydium', 'Meteora'],
      },
      transaction: '',
      ttlSeconds: 30,
      // The slot of the simulation: the wallet sends from a node at least this far.
      minContextSlot: 99,
    })
    // What the wallet is given has explicit limits and a priority fee (the figures are tested with the transaction).
    expect(readTransaction(response.transaction ?? '').budgetKinds).toEqual([3, 4, 2])
  })

  it('turns the amount of a scaled stock token into raw units and back, so a shown balance can be sold whole', async () => {
    const scaled = { decimals: 8, multiplier: '1.0028200945446666' }
    const getOrder = vi.fn(() =>
      Promise.resolve(orderOf({ inputMint: STOCK, outputMint: USDC, inAmount: '99718783', outAmount: '1000000' })),
    )
    const swap = createSwapService({
      chain: fakeChain().chain,
      jupiter: { getOrder },
      readMint: (mint) => Promise.resolve(mint === STOCK ? scaled : (mints[mint] ?? scaled)),
      settings: testConfig.swap,
      stockMints: { has: (mint) => Promise.resolve(mint === STOCK) },
      guard: reliable,
    })
    const response = await swap({ taker: TAKER, mint: STOCK, side: 'sell', amount: '1' })
    expect(getOrder).toHaveBeenCalledWith(expect.objectContaining({ amount: 99_718_783n }))
    expect(response.quote.spendAmount).toBeCloseTo(1, 6)
  })

  // Quotes of 11 December 2026 for 10 USDC: "You get" is the raw amount of the route times the multiplier of the stock, which
  // is the amount the wallet shows. The price per share follows from it (AVGOx $352.11, NVDAx $127.88).
  it.each([
    { name: 'AVGOx', multiplier: '1.0062', outAmount: '2820018', receive: 0.0284, pricePerShare: 352.11 },
    { name: 'NVDAx', multiplier: '1.0028', outAmount: '7795175', receive: 0.0782, pricePerShare: 127.88 },
  ])(
    'quotes $name in the amount the wallet shows, not the raw amount',
    async ({ multiplier, outAmount, pricePerShare, receive }) => {
      const swap = createSwapService({
        chain: fakeChain().chain,
        jupiter: { getOrder: vi.fn(() => Promise.resolve(orderOf({ outAmount, otherAmountThreshold: outAmount }))) },
        readMint: (mint) =>
          Promise.resolve(
            mint === STOCK ? { decimals: 8, multiplier } : (mints[mint] ?? { decimals: 6, multiplier: '1' }),
          ),
        settings: testConfig.swap,
        stockMints: { has: (mint) => Promise.resolve(mint === STOCK) },
        guard: reliable,
      })
      const { quote } = await swap(buy)
      expect(quote.receiveAmount).toBeCloseTo(receive, 3)
      expect(quote.spendAmount / quote.receiveAmount).toBeCloseTo(pricePerShare, 0)
    },
  )

  it('refuses a token that is not a listed tokenized stock, before it reads or quotes anything', async () => {
    const getOrder = vi.fn(() => Promise.resolve(orderOf()))
    await expect(serviceWith({ getOrder })({ ...buy, mint: TAKER })).rejects.toMatchObject({ code: 'unsupported_mint' })
    expect(getOrder).not.toHaveBeenCalled()
  })

  it('refuses a stock that has no reliable price, before it quotes anything', async () => {
    const getOrder = vi.fn(() => Promise.resolve(orderOf()))
    const unreliable = { assess: () => Promise.resolve(assessmentOf([[STOCK, 'thin_pool']])) }
    await expect(serviceWith({ getOrder }, undefined, unreliable)(buy)).rejects.toMatchObject({
      code: 'unsupported_mint',
    })
    expect(getOrder).not.toHaveBeenCalled()
  })

  it('refuses an amount that is zero, has too many decimals, or swaps the quote token for itself', async () => {
    const swap = serviceWith({})
    await expect(swap({ ...buy, amount: '0' })).rejects.toThrow(SwapRefused)
    await expect(swap({ ...buy, amount: '0.0000001' })).rejects.toThrow(SwapRefused)
    await expect(swap({ ...buy, mint: USDC, amount: '1' })).rejects.toThrow(SwapRefused)
  })

  it('refuses an amount beyond the 64-bit integer of the router, before it quotes anything', async () => {
    const getOrder = vi.fn(() => Promise.resolve(orderOf()))
    await expect(serviceWith({ getOrder })({ ...buy, amount: '99999999999999' })).rejects.toMatchObject({
      code: 'invalid_swap',
    })
    expect(getOrder).not.toHaveBeenCalled()
  })

  it('refuses a price impact above the limit, and prepares no transaction', async () => {
    const { chain, asked } = fakeChain()
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ priceImpactPct: '0.051' })) }, chain)
    await expect(swap(buy)).rejects.toMatchObject({ code: 'price_impact_too_high' })
    expect(asked).toHaveLength(0)
  })

  it('warns of a high price impact that is still allowed', async () => {
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ priceImpactPct: '0.02' })) })
    expect((await swap(buy)).quote.highPriceImpact).toBe(true)
  })

  it('does not hand out a transaction for a different swap than asked', async () => {
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ inAmount: '99' })) })
    await expect(swap(buy)).rejects.toThrow(/different swap/)
  })

  // Jupiter quotes a price for a wallet that cannot pay, and says why instead of building the transaction.
  it.each([
    ['the wallet lacks the token', { errorCode: 1, errorMessage: 'Insufficient funds' }, 'insufficient_funds'],
    ['the wallet lacks SOL for the fee', { errorCode: 2, errorMessage: 'Top up 0.01 SOL for gas' }, 'insufficient_sol'],
    ['the router built nothing for another reason', { errorCode: 3, errorMessage: 'Nope' }, 'route_refused'],
  ])('answers %s with %s', async (_name, error, code) => {
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ transaction: '', ...error })) })
    await expect(swap(buy)).rejects.toMatchObject({ code })
  })

  it('hands the quote of the router to the refusal of a wallet that cannot pay', async () => {
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ transaction: '', errorCode: 1 })) })
    await expect(swap(buy)).rejects.toMatchObject({
      code: 'insufficient_funds',
      quote: { spendMint: USDC, spendAmount: 10 },
    })
  })

  it('hands no quote to the refusal of a wallet that lacks SOL', async () => {
    const swap = serviceWith({ getOrder: () => Promise.resolve(orderOf({ transaction: '', errorCode: 2 })) })
    await expect(swap(buy)).rejects.toMatchObject({ code: 'insufficient_sol', quote: undefined })
  })
})
