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
