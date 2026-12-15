import { z } from 'zod'

import { slice } from './slice'

// The most signatures that getSignaturesForAddress returns in one call.
const MAX_SIGNATURES_PER_CALL = 1000

/**
 * The track records of wallets before news come from the Movers API at `moversBaseUrl`, kept `ttlSeconds`. The buys of
 * the wallets that a user follows are read from the chain (`SOLANA_RPC_URL`): back `lookbackHours` at the most, at
 * most `maxSignatures` transactions of a wallet, and a wallet is read again after `cacheSeconds`.
 */
export const smartWallets = slice(
  {
    MOVERS_BASE_URL: z.httpUrl().default('https://movers.angler.network'),
    SMART_WALLETS_TTL_SECONDS: z.coerce.number().int().positive().default(300),
    SMART_WALLETS_MAX: z.coerce.number().int().positive().default(300),
    SMART_WALLETS_PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(100),
    SMART_WALLETS_LOOKBACK_HOURS: z.coerce.number().int().positive().default(48),
    SMART_WALLET_NEWS_WINDOW_HOURS: z.coerce.number().int().positive().default(1),
    SMART_WALLET_MIN_BUY_USD: z.coerce.number().nonnegative().default(5),
    WALLET_ACTIVITY_MAX_SIGNATURES: z.coerce.number().int().positive().max(MAX_SIGNATURES_PER_CALL).default(20),
    WALLET_ACTIVITY_CACHE_SECONDS: z.coerce.number().int().nonnegative().default(10),
    WALLET_ACTIVITY_TX_CACHE_SECONDS: z.coerce.number().int().nonnegative().default(600),
    WALLET_ACTIVITY_RPC_CONCURRENCY: z.coerce.number().int().positive().default(4),
    WALLET_ACTIVITY_MAX_PENDING_CALLS: z.coerce.number().int().positive().default(500),
  },
  (e) => ({
    smartWallets: {
      moversBaseUrl: e.MOVERS_BASE_URL,
      ttlSeconds: e.SMART_WALLETS_TTL_SECONDS,
      /** The most wallets read from Movers, all pages together, and the wallets of one page. */
      maxWallets: e.SMART_WALLETS_MAX,
      pageSize: e.SMART_WALLETS_PAGE_SIZE,
      lookbackHours: e.SMART_WALLETS_LOOKBACK_HOURS,
      /** The news of a token counts for a buy when it came out within this many hours after it. */
      newsWindowHours: e.SMART_WALLET_NEWS_WINDOW_HOURS,
      /** A buy that cost less than this (USD) is left out. It is dust, or the rent of a new token account. */
      minBuyUsd: e.SMART_WALLET_MIN_BUY_USD,
      maxSignatures: e.WALLET_ACTIVITY_MAX_SIGNATURES,
      cacheSeconds: e.WALLET_ACTIVITY_CACHE_SECONDS,
      /** What was read from a transaction is kept this long: a finished transaction does not change. */
      txCacheSeconds: e.WALLET_ACTIVITY_TX_CACHE_SECONDS,
      /** The most RPC calls of the activity feed that run at once. */
      rpcConcurrency: e.WALLET_ACTIVITY_RPC_CONCURRENCY,
      /** The calls running or waiting for a turn past which the feed answers busy. */
      maxPendingCalls: e.WALLET_ACTIVITY_MAX_PENDING_CALLS,
    },
  }),
)
