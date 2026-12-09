import { z } from 'zod'

import { solanaAddressSchema } from './schemas'

export const swapSideSchema = z.enum(['buy', 'sell'])
export type SwapSide = z.infer<typeof swapSideSchema>

/** A plain decimal number as the user typed it: digits, at most one point, no sign and no exponent. */
export const decimalAmountSchema = z.string().regex(/^\d{1,20}(\.\d{1,18})?$/)

export const swapRequestSchema = z.object({
  /** The wallet that signs: it pays and receives. */
  taker: solanaAddressSchema,
  /** The tokenized stock. A buy spends the quote token of the backend (USDC) for it; a sell spends it for USDC. */
  mint: solanaAddressSchema,
  side: swapSideSchema,
  /** What is spent, in whole units of that token: USDC on a buy, the stock token on a sell. */
  amount: decimalAmountSchema,
})
export type SwapRequest = z.infer<typeof swapRequestSchema>

export const swapQuoteSchema = z.object({
  spendMint: solanaAddressSchema,
  receiveMint: solanaAddressSchema,
  /** Whole units, for display; the signed transaction carries the exact amounts. */
  spendAmount: z.number().nonnegative(),
  receiveAmount: z.number().nonnegative(),
  /** The least the user receives at the slippage of the quote. */
  minReceiveAmount: z.number().nonnegative(),
  slippageBps: z.number().int().nonnegative(),
  /** In percent, for example 0.35 for 0.35%. Null in demo mode: a recorded price has no pool to measure against. */
  priceImpactPct: z.number().nullable(),
  /** True when the price impact is high enough that the app must warn, though the backend still allows it. */
  highPriceImpact: z.boolean(),
  /** The names of the venues of the route. */
  route: z.array(z.string()),
})
export type SwapQuote = z.infer<typeof swapQuoteSchema>

export const swapResponseSchema = z.object({
  quote: swapQuoteSchema,
  /** Base64 of the unsigned transaction. The wallet signs and sends it. Null in demo mode: a demo never hands a wallet a transaction. */
  transaction: z.base64().nullable(),
  /** How long the quote and the transaction stay good, counted from the moment this answer arrives. */
  ttlSeconds: z.number().int().positive(),
  /** The slot the quote was routed at; the wallet sends from a node at least this far. */
  minContextSlot: z.number().int().nonnegative(),
})
export type SwapResponse = z.infer<typeof swapResponseSchema>

/** The refusal of a swap the wallet cannot pay for: the quote of the router is still shown, and no transaction is handed out. */
export const insufficientFundsBodySchema = z.object({
  error: z.literal('insufficient_funds'),
  quote: swapQuoteSchema.optional(),
})
