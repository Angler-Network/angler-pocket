import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createAnglerClient } from './angler-client'
import { cachedSource } from './cached-source'
import { createCoingeckoNewsMarket } from './coingecko-market'
import { createDemoDeps, recordedStablecoinMints } from './demo'
import type { NewsDeps } from './service'

/** Demo mode serves the recorded news, tokens and prices; live mode uses Angler and Coingecko. */
export function createNewsDeps(config: Config, coingecko: CoingeckoData): NewsDeps {
  if (config.demo) return createDemoDeps()
  return {
    source: cachedSource(createAnglerClient(config), config.cacheTtlSeconds),
    market: createCoingeckoNewsMarket(coingecko, recordedStablecoinMints()),
  }
}
