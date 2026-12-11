import type { OhlcvCandle } from '@angler-pocket/shared'
import { z } from 'zod'

// Coingecko sends every number as a decimal string. A missing price is null; a missing change or reserve can also be ''.
const decimal = z.string().trim().min(1).transform(Number).pipe(z.number())
const priceByAddress = z.record(z.string(), decimal.nullable())
const optionalDecimal = z.union([z.literal('').transform(() => null), decimal]).nullable()
const optionalDecimalByAddress = z.record(z.string(), optionalDecimal)

export const tokenPriceResponseSchema = z.object({
  data: z.object({
    attributes: z.object({
      token_prices: priceByAddress,
      h24_price_change_percentage: optionalDecimalByAddress.optional(),
      total_reserve_in_usd: optionalDecimalByAddress.optional(),
    }),
  }),
})

/** `/simple/token_price/solana`: the coin price by contract address; a coin that Coingecko cannot price has no entry or a null price. */
export const coinPricesResponseSchema = z.record(z.string(), z.object({ usd: z.number().nullish() }))

export const tokensMultiResponseSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        name: z.string().nullish(),
        symbol: z.string().nullish(),
        image_url: z.url().nullish().catch(null),
      }),
      relationships: z.object({ top_pools: z.object({ data: z.array(z.object({ id: z.string() })) }) }).optional(),
    }),
  ),
  // The pools of `include=top_pools`, with the reserve of each.
  included: z
    .array(
      z.object({ id: z.string(), attributes: z.object({ reserve_in_usd: optionalDecimal.optional() }).optional() }),
    )
    .optional(),
})

/** A pool OHLCV row: [time in s, open, high, low, close, volume]. The recorded fixtures keep the same rows. */
export const ohlcvRowSchema = z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])
export type OhlcvRow = z.infer<typeof ohlcvRowSchema>

/** `timeShift` (s) moves the candle in time: the demo replays a recording as if it ended now. */
export function candleFromRow([time, open, high, low, close, volume]: OhlcvRow, timeShift = 0): OhlcvCandle {
  return { time: time + timeShift, open, high, low, close, volume }
}

export const ohlcvResponseSchema = z.object({
  data: z.object({ attributes: z.object({ ohlcv_list: z.array(ohlcvRowSchema) }) }),
})

export const categoryCoinsSchema = z.array(
  z.object({
    id: z.string(),
    symbol: z.string(),
    name: z.string(),
    image: z.url().nullish().catch(null),
  }),
)

export const coinPlatformsSchema = z.array(
  z.object({ id: z.string(), platforms: z.record(z.string(), z.string().nullable()).optional() }),
)
