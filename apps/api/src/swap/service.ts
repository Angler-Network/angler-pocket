import type { SwapRequest, SwapResponse } from '@angler-pocket/shared'

import type { Config } from '../config'
import { UpstreamError } from '../upstream'
import { fromRawUnits, toRawUnits } from './amount'
import type { JupiterClient, JupiterQuote } from './jupiter'
import type { MintReader } from './mint-info'
import type { StockMints } from './stock-mints'
import { SwapRefused } from './refused'

const PERCENT = 100

type SwapDeps = {
  jupiter: JupiterClient
  readMint: MintReader
  stockMints: StockMints
  settings: Config['swap']
}

function routeNames(quote: JupiterQuote): string[] {
  const labels = quote.routePlan.flatMap((step) => (step.swapInfo.label === undefined ? [] : [step.swapInfo.label]))
  return [...new Set(labels)]
}

/** Builds the quote and the unsigned transaction of a buy (quote token for the stock) or a sell (the reverse). */
export function createSwapService({ jupiter, readMint, settings, stockMints }: SwapDeps) {
  return async function swap(request: SwapRequest): Promise<SwapResponse> {
    const { quoteMint, maxPriceImpactPct, quoteTtlSeconds, slippageBps, warnPriceImpactPct } = settings
    if (request.mint === quoteMint) throw new SwapRefused('invalid_swap')
    // Only the tokenized stocks the app lists: this route is not a swap of any token for anyone.
    if (!(await stockMints.has(request.mint))) throw new SwapRefused('unsupported_mint')
    const [spendMint, receiveMint] = request.side === 'buy' ? [quoteMint, request.mint] : [request.mint, quoteMint]
    const [spend, receive] = await Promise.all([readMint(spendMint), readMint(receiveMint)])
    // The user types what the wallet shows; the raw amount is what the route and the chain use.
    const amount = toRawUnits(request.amount, spend.decimals, spend.multiplier)
    if (amount === null || amount === 0n) throw new SwapRefused('invalid_swap')

    const quote = await jupiter.getQuote({ inputMint: spendMint, outputMint: receiveMint, amount, slippageBps })
    // The transaction is built from this quote, so a quote for something else is never signed.
    if (quote.inputMint !== spendMint || quote.outputMint !== receiveMint || quote.inAmount !== amount.toString()) {
      throw new UpstreamError('jupiter', 'jupiter quoted a different swap than asked')
    }
    const priceImpactPct = Math.abs(Number(quote.priceImpactPct)) * PERCENT
    if (priceImpactPct > maxPriceImpactPct) throw new SwapRefused('price_impact_too_high')

    const transaction = await jupiter.buildSwap(quote, request.taker)

    return {
      quote: {
        spendMint,
        receiveMint,
        spendAmount: fromRawUnits(amount, spend.decimals, spend.multiplier),
        receiveAmount: fromRawUnits(quote.outAmount, receive.decimals, receive.multiplier),
        minReceiveAmount: fromRawUnits(quote.otherAmountThreshold, receive.decimals, receive.multiplier),
        slippageBps: quote.slippageBps,
        priceImpactPct,
        highPriceImpact: priceImpactPct >= warnPriceImpactPct,
        route: routeNames(quote),
      },
      transaction,
      ttlSeconds: quoteTtlSeconds,
      minContextSlot: quote.contextSlot,
    }
  }
}

export type SwapService = ReturnType<typeof createSwapService>
