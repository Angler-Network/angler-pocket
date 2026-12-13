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

export const tokensMultiResponseSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({
        address: z.string(),
        name: z.string().nullish(),
        symbol: z.string().nullish(),
        image_url: z.url().nullish().catch(null),
        volume_usd: z.object({ h24: optionalDecimal.optional() }).nullish().catch(null),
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
/** The chains of Coingecko; the native coin of a chain is a Coingecko coin id (SOL is `solana`). */
export const assetPlatformsSchema = z.array(z.object({ id: z.string(), native_coin_id: z.string().nullish() }))

/** `/simple/price`: the price of a coin over all its markets, by coin id. */
export const coinPricesSchema = z.record(
  z.string(),
  z.object({ usd: z.number().positive().optional(), usd_24h_change: z.number().nullish() }),
)

const tokenRef = z.object({ data: z.object({ id: z.string() }) })

/** The pools of one token on one network, with the price of each side and the reserve. */
export const tokenPoolsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      attributes: z.object({
        base_token_price_usd: optionalDecimal.optional(),
        quote_token_price_usd: optionalDecimal.optional(),
        reserve_in_usd: optionalDecimal.optional(),
      }),
      relationships: z.object({ base_token: tokenRef, quote_token: tokenRef }),
    }),
  ),
})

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

/** `/rwas/list`: every real world asset with its id. A symbol is not unique: `bz` is a stock and a commodity. */
export const rwaListSchema = z.array(z.object({ id: z.string(), symbol: z.string(), asset_type: z.string() }))

/** A row of `/rwas/markets`: the aggregated price over all tokenized venues. An asset with no tokenized market has no price. */
export const rwaMarketRowSchema = z.object({
  id: z.string(),
  tokenized_market_data: z.object({ current_price: z.number().nullish() }).nullish(),
})

/** `/rwas/markets`: the rows are read one by one by the client, so one bad row costs that stock only, not the batch. */
export const rwaMarketsSchema = z.array(z.unknown())

/** `/rwas/{id}/tickers` (Basic plan and above): one row for each pair on each venue, with its USD volume. */
export const rwaTickersSchema = z.object({
  tickers: z.array(
    z.object({
      market: z.object({ name: z.string(), identifier: z.string() }),
      converted_volume: z.object({ usd: z.number().nullable() }),
      is_stale: z.boolean(),
      is_anomaly: z.boolean(),
    }),
  ),
})
