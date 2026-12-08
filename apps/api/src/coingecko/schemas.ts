import { z } from 'zod'

// Coingecko sends every number as a decimal string.
const decimal = z.string().min(1).transform(Number).pipe(z.number())
const decimalByAddress = z.record(z.string(), decimal.nullable())

export const tokenPriceResponseSchema = z.object({
  data: z.object({
    attributes: z.object({
      token_prices: decimalByAddress,
      h24_price_change_percentage: decimalByAddress.optional(),
      total_reserve_in_usd: decimalByAddress.optional(),
    }),
  }),
})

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
})

const ohlcvRowSchema = z.tuple([z.number(), z.number(), z.number(), z.number(), z.number(), z.number()])

export const ohlcvResponseSchema = z.object({
  data: z.object({ attributes: z.object({ ohlcv_list: z.array(ohlcvRowSchema) }) }),
})
