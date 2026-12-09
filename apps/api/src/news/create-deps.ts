import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import type { LiveSources } from '../sources'
import { createAnglerClient } from './angler-client'
import { cachedSource } from './cached-source'
import { createCoingeckoNewsMarket } from './coingecko-market'
import { createDemoDeps } from './demo'
import type { NewsDeps } from './service'

/** Demo mode (no live sources) serves the recorded news, tokens and prices; live mode uses Angler and Coingecko. */
export function createNewsDeps(config: Config, coingecko: CoingeckoData, sources: LiveSources | null): NewsDeps {
  if (sources === null) return createDemoDeps(config.afterHours.minImportance)
  return {
    source: cachedSource(createAnglerClient(config), config.cacheTtlSeconds),
    market: createCoingeckoNewsMarket(coingecko, sources.stablecoins),
  }
}
