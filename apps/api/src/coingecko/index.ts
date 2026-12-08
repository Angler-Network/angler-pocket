import type { Config } from '../config'
import type { Fetch } from '../upstream'
import { createCoingeckoClient } from './client'
import { createMarket } from './market'
import { createPriceHistory } from './price-history'

export function createCoingeckoData(config: Config, fetchImpl: Fetch = fetch) {
  const client = createCoingeckoClient(config, fetchImpl)
  const market = createMarket(config, client)
  return { market, priceHistory: createPriceHistory(config, client, market) }
}

export type CoingeckoData = ReturnType<typeof createCoingeckoData>
