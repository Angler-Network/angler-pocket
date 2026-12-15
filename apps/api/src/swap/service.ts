import type { SwapQuote, SwapRequest, SwapResponse } from '@angler-pocket/shared'

import type { Config } from '../core/config'
import { UpstreamError } from '../core/upstream'
import { fromRawUnits, toRawUnits } from './amount'
import type { Chain } from './chain'
import type { JupiterClient, JupiterOrder } from './jupiter'
import type { MintReader } from './mint-info'
import type { StockGuard } from '../stock-guard/guard'
import type { StockMints } from '../stock-guard/stock-mints'
import { SwapRefused } from './refused'
import { prepareWalletTransaction } from './wallet-transaction'

const PERCENT = 100
// The router takes the amount as an unsigned 64-bit integer; a larger one is a typo, not a swap.
const MAX_RAW_AMOUNT = 2n ** 64n - 1n

type SwapDeps = {
  chain: Chain
  jupiter: JupiterClient
  readMint: MintReader
  stockMints: StockMints
  guard: StockGuard
  settings: Config['swap']
}

function routeNames(quote: JupiterOrder): string[] {
  const labels = quote.routePlan.flatMap((step) => (step.swapInfo.label === undefined ? [] : [step.swapInfo.label]))
  return [...new Set(labels)]
}

// What the order answers when the router quoted a price but could not build the transaction (Jupiter's error codes).
const ORDER_INSUFFICIENT_FUNDS = 1
const ORDER_INSUFFICIENT_SOL = 2

function refusalOf(order: JupiterOrder, quote: SwapQuote): SwapRefused {
  if (order.errorCode === ORDER_INSUFFICIENT_FUNDS)
    return new SwapRefused('insufficient_funds', undefined, undefined, quote)
  if (order.errorCode === ORDER_INSUFFICIENT_SOL) return new SwapRefused('insufficient_sol')
  return new SwapRefused(
    'route_refused',
    undefined,
    `jupiter built no transaction: ${order.errorMessage ?? 'no reason'}`,
  )
}

/**
 * Builds the quote and the transaction of a buy (quote token for the stock) or a sell (the reverse): the order of Jupiter,
 * then the transaction made fit for the wallet (simulated, with limits and a priority fee).
 */
export function createSwapService({ chain, guard, jupiter, readMint, settings, stockMints }: SwapDeps) {
  return async function swap(request: SwapRequest): Promise<SwapResponse> {
    const { quoteMint, maxPriceImpactPct, quoteTtlSeconds, slippageBps, warnPriceImpactPct } = settings
    if (request.mint === quoteMint) throw new SwapRefused('invalid_swap')
    // Only the tokenized stocks the app lists: this route is not a swap of any token for anyone.
    if (!(await stockMints.has(request.mint))) throw new SwapRefused('unsupported_mint')
    // A stock whose pool is thin or far from the all-venue price is not traded: the quote would be built on a wrong price.
    const { referenceFailed, unreadable, unreliable } = await guard.assess([request.mint])
    const reason = unreliable.get(request.mint)
    if (reason !== undefined) throw new SwapRefused('unsupported_mint', undefined, `no reliable price: ${reason}`)
    // A price that could not be checked is not trusted either, but that is not the token's fault: the user can retry.
    if (unreadable.has(request.mint) || referenceFailed) {
      throw new UpstreamError('coingecko', 'the price of the stock could not be checked')
    }
    const [spendMint, receiveMint] = request.side === 'buy' ? [quoteMint, request.mint] : [request.mint, quoteMint]
    const [spend, receive] = await Promise.all([readMint(spendMint), readMint(receiveMint)])
    // The user types what the wallet shows; the raw amount is what the route and the chain use.
    const amount = toRawUnits(request.amount, spend.decimals, spend.multiplier)
    if (amount === null || amount === 0n || amount > MAX_RAW_AMOUNT) throw new SwapRefused('invalid_swap')

    const quote = await jupiter.getOrder({
      inputMint: spendMint,
      outputMint: receiveMint,
      amount,
      slippageBps,
      taker: request.taker,
    })
    // The transaction comes with this quote, so a quote for something else is never signed.
    if (quote.inputMint !== spendMint || quote.outputMint !== receiveMint || quote.inAmount !== amount.toString()) {
      throw new UpstreamError('jupiter', 'jupiter quoted a different swap than asked')
    }
    const priceImpactPct = Math.abs(Number(quote.priceImpactPct)) * PERCENT
    if (priceImpactPct > maxPriceImpactPct) throw new SwapRefused('price_impact_too_high')

    const swapQuote: SwapQuote = {
      spendMint,
      receiveMint,
      spendAmount: fromRawUnits(amount, spend.decimals, spend.multiplier),
      receiveAmount: fromRawUnits(quote.outAmount, receive.decimals, receive.multiplier),
      minReceiveAmount: fromRawUnits(quote.otherAmountThreshold, receive.decimals, receive.multiplier),
      slippageBps: quote.slippageBps,
      priceImpactPct,
      highPriceImpact: priceImpactPct >= warnPriceImpactPct,
      route: routeNames(quote),
    }

    if (quote.transaction === undefined || quote.transaction === null || quote.transaction === '')
      throw refusalOf(quote, swapQuote)
    const wallet = await prepareWalletTransaction(quote.transaction, request.taker, chain, {
      minMicroLamports: settings.minPriorityMicroLamports,
      maxLamports: settings.maxPriorityLamports,
    })

    return {
      quote: swapQuote,
      transaction: wallet.transaction,
      ttlSeconds: quoteTtlSeconds,
      minContextSlot: wallet.slot,
    }
  }
}

export type SwapService = ReturnType<typeof createSwapService>
