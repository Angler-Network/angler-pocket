import type { CoingeckoData } from '../coingecko'
import type { Config } from '../core/config'
import type { LiveSources } from './live-sources'
import { createAnglerClient } from '../angler/client'
import { cachedSource } from '../news/cached-source'
import { createLiveStockGuard } from '../stock-guard/guard'
import { createPriceCheck } from '../stock-guard/price-check'
import { createStockMints } from './stock-mints'
import { createCoingeckoNewsMarket } from '../news/coingecko-market'
import { createDemoDeps } from '../demo/news'
import { stockCompanies } from '../news/story/stock-company'
import type { NewsDeps } from '../news/service'

/** Demo mode (no live sources) serves the recorded news, tokens and prices; live mode uses Angler and Coingecko. */
export function createNewsDeps(config: Config, coingecko: CoingeckoData, sources: LiveSources | null): NewsDeps {
  if (sources === null) return createDemoDeps(config.afterHours.minImportance)
  return {
    source: cachedSource(createAnglerClient(config), config.cacheTtlSeconds),
    market: createCoingeckoNewsMarket(
      coingecko,
      sources.stablecoins,
      createPriceCheck(createStockMints(sources), createLiveStockGuard(config, coingecko, sources.reference.prices)),
      stockCompanies(sources.tickerMap),
    ),
  }
}
