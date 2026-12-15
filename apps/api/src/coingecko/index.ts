import type { Config } from '../core/config'
import { createMintMultipliers } from '../solana/mint-multipliers'
import type { Fetch } from '../core/upstream'
import { createCoingeckoClient } from './client'
import { createMarket, type Market } from './market/market'
import { createNativeCoin } from './market/native-coin'
import { MS_PER_SECOND } from '../core/time'

export function createCoingeckoMarket(config: Config, fetchImpl: Fetch = fetch): Market {
  const client = createCoingeckoClient(config, fetchImpl)
  const multipliers = createMintMultipliers(
    {
      url: config.solanaRpcUrl,
      timeoutMs: config.rpcTimeoutMs,
      ttlMs: config.mintMultiplierTtlSeconds * MS_PER_SECOND,
      staleMs: config.mintMultiplierStaleSeconds * MS_PER_SECOND,
    },
    fetchImpl,
  )
  return createMarket(config, client, multipliers, Date.now, createNativeCoin(config, client))
}
