import type { Config } from '../core/config'
import { createMintMultipliers } from '../solana/mint-multipliers'
import type { Fetch } from '../core/upstream'
import { createCoingeckoClient } from './client'
import { createMarket } from './market/market'
import { createNativeCoin } from './market/native-coin'

const MS_PER_SECOND = 1000

export function createCoingeckoData(config: Config, fetchImpl: Fetch = fetch) {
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
  return { market: createMarket(config, client, multipliers, Date.now, createNativeCoin(config, client)) }
}

export type CoingeckoData = ReturnType<typeof createCoingeckoData>
