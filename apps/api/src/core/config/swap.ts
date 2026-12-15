import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { optionalSecret, slice } from './slice'

const MAX_BPS = 10_000
// Circle's USDC on Solana mainnet: the token a stock is bought and sold for.
const DEFAULT_QUOTE_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

export const swap = slice(
  {
    JUPITER_BASE_URL: z.httpUrl().default('https://api.jup.ag/swap/v2'),
    JUPITER_API_KEY: optionalSecret,
    SWAP_QUOTE_MINT: solanaAddressSchema.default(DEFAULT_QUOTE_MINT),
    SWAP_SLIPPAGE_BPS: z.coerce.number().int().min(0).max(MAX_BPS).default(50),
    SWAP_MAX_PRICE_IMPACT_PCT: z.coerce.number().positive().default(5),
    SWAP_WARN_PRICE_IMPACT_PCT: z.coerce.number().positive().default(1),
    SWAP_MINT_CACHE_SIZE: z.coerce.number().int().positive().default(500),
    JUPITER_MAX_CALLS_PER_MINUTE: z.coerce.number().int().positive().default(30),
    SWAP_QUOTE_TTL_SECONDS: z.coerce.number().int().positive().default(30),
    SWAP_MIN_PRIORITY_MICROLAMPORTS: z.coerce.number().int().positive().default(20_000),
    SWAP_MAX_PRIORITY_LAMPORTS: z.coerce.number().int().positive().default(500_000),
  },
  (e) => ({
    swap: {
      jupiterBaseUrl: e.JUPITER_BASE_URL,
      jupiterApiKey: e.JUPITER_API_KEY,
      quoteMint: e.SWAP_QUOTE_MINT,
      slippageBps: e.SWAP_SLIPPAGE_BPS,
      maxPriceImpactPct: e.SWAP_MAX_PRICE_IMPACT_PCT,
      warnPriceImpactPct: e.SWAP_WARN_PRICE_IMPACT_PCT,
      mintCacheSize: e.SWAP_MINT_CACHE_SIZE,
      jupiterMaxCallsPerMinute: e.JUPITER_MAX_CALLS_PER_MINUTE,
      quoteTtlSeconds: e.SWAP_QUOTE_TTL_SECONDS,
      /** Micro-lamports per compute unit: the least priority fee of a swap. */
      minPriorityMicroLamports: e.SWAP_MIN_PRIORITY_MICROLAMPORTS,
      /** The most priority fee that one swap may cost, in lamports. */
      maxPriorityLamports: e.SWAP_MAX_PRIORITY_LAMPORTS,
    },
  }),
)
