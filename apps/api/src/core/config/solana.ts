import { z } from 'zod'

import { slice } from './slice'

export const solana = slice(
  {
    SOLANA_RPC_URL: z.httpUrl(),
    RPC_TIMEOUT_MS: z.coerce.number().int().positive(),
    MINT_MULTIPLIER_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    MINT_MULTIPLIER_STALE_SECONDS: z.coerce.number().int().positive().default(86_400),
  },
  (e) => ({
    solanaRpcUrl: e.SOLANA_RPC_URL,
    rpcTimeoutMs: e.RPC_TIMEOUT_MS,
    /** How long the UI amount multiplier of a mint is kept before the chain is read again. */
    mintMultiplierTtlSeconds: e.MINT_MULTIPLIER_TTL_SECONDS,
    /** How long the last multiplier of a mint is served when the chain cannot be read. */
    mintMultiplierStaleSeconds: e.MINT_MULTIPLIER_STALE_SECONDS,
  }),
)
