import type { Config } from '../config'
import { createMintMultipliers } from '../solana/mint-multipliers'
import type { Fetch } from '../upstream'
import { createCoingeckoClient } from './client'
import { createMarket } from './market'
import { createPriceHistory } from './price-history'

const MS_PER_SECOND = 1000

export function createCoingeckoData(config: Config, fetchImpl: Fetch = fetch) {
  const client = createCoingeckoClient(config, fetchImpl)
  const multipliers = createMintMultipliers(
    {
      url: config.solanaRpcUrl,
      timeoutMs: config.rpcTimeoutMs,
      ttlMs: config.mintMultiplierTtlSeconds * MS_PER_SECOND,
    },
    fetchImpl,
  )
  const market = createMarket(config, client, multipliers)
  return { market, priceHistory: createPriceHistory(config, client, market) }
}

export type CoingeckoData = ReturnType<typeof createCoingeckoData>
