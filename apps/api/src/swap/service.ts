import type { SwapRequest, SwapResponse } from '@angler-pocket/shared'

import type { Config } from '../config'
import { UpstreamError } from '../upstream'
import { fromBaseUnits, toBaseUnits } from './amount'
import type { JupiterClient, JupiterQuote } from './jupiter'
import type { MintDecimals } from './mint-decimals'
import { SwapRefused } from './refused'

const MS_PER_SECOND = 1000
const PERCENT = 100
const BAD_REQUEST = 400

type SwapDeps = {
  jupiter: JupiterClient
  decimalsOf: MintDecimals
  settings: Config['swap']
  now?: () => number
}

/** Jupiter answers 400 when there is no route, not enough liquidity, or the token cannot be traded. */
function noRouteOn(failure: unknown): unknown {
  return failure instanceof UpstreamError && failure.status === BAD_REQUEST ? new SwapRefused('no_route') : failure
}

function routeNames(quote: JupiterQuote): string[] {
  const labels = quote.routePlan.flatMap((step) => (step.swapInfo.label === undefined ? [] : [step.swapInfo.label]))
  return [...new Set(labels)]
}

/** Builds the quote and the unsigned transaction of a buy (quote token for the stock) or a sell (the reverse). */
export function createSwapService({ decimalsOf, jupiter, now = Date.now, settings }: SwapDeps) {
  return async function swap(request: SwapRequest): Promise<SwapResponse> {
    const { quoteMint, maxPriceImpactPct, quoteTtlSeconds, slippageBps } = settings
    if (request.mint === quoteMint) throw new SwapRefused('invalid_swap')
    const [spendMint, receiveMint] = request.side === 'buy' ? [quoteMint, request.mint] : [request.mint, quoteMint]
    const [spendDecimals, receiveDecimals] = await Promise.all([decimalsOf(spendMint), decimalsOf(receiveMint)])
    const amount = toBaseUnits(request.amount, spendDecimals)
    if (amount === null || amount === 0n) throw new SwapRefused('invalid_swap')

    const quote = await jupiter
      .getQuote({ inputMint: spendMint, outputMint: receiveMint, amount, slippageBps })
      .catch((failure: unknown) => {
        throw noRouteOn(failure)
      })
    // The transaction is built from this quote, so a quote for something else is never signed.
    if (quote.inputMint !== spendMint || quote.outputMint !== receiveMint || quote.inAmount !== amount.toString()) {
      throw new UpstreamError('jupiter', 'jupiter quoted a different swap than asked')
    }
    const priceImpactPct = Math.abs(Number(quote.priceImpactPct)) * PERCENT
    if (priceImpactPct > maxPriceImpactPct) throw new SwapRefused('price_impact_too_high')

    const transaction = await jupiter.buildSwap(quote, request.taker).catch((failure: unknown) => {
      throw noRouteOn(failure)
    })

    return {
      quote: {
        spendMint,
        receiveMint,
        spendAmount: fromBaseUnits(amount, spendDecimals),
        receiveAmount: fromBaseUnits(quote.outAmount, receiveDecimals),
        minReceiveAmount: fromBaseUnits(quote.otherAmountThreshold, receiveDecimals),
        slippageBps: quote.slippageBps,
        priceImpactPct,
        route: routeNames(quote),
      },
      transaction,
      expiresAt: new Date(now() + quoteTtlSeconds * MS_PER_SECOND).toISOString(),
      minContextSlot: quote.contextSlot,
    }
  }
}

export type SwapService = ReturnType<typeof createSwapService>
