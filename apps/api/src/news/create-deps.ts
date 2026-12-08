import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createAnglerClient } from './angler-client'
import { createCoingeckoNewsMarket } from './coingecko-market'
import { createDemoDeps, recordedStablecoinMints } from './demo'
import type { NewsDeps } from './service'

/** Demo mode serves the recorded news, tokens and prices; live mode uses Angler and Coingecko. */
export function createNewsDeps(config: Config, coingecko: CoingeckoData): NewsDeps {
  if (config.demo) return createDemoDeps()
  if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required when DEMO_MODE is false')
  return {
    source: createAnglerClient({ baseUrl: config.angler.baseUrl, apiKey: config.angler.apiKey }),
    market: createCoingeckoNewsMarket(coingecko, recordedStablecoinMints()),
  }
}
