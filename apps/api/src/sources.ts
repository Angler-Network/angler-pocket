import { createCoingeckoClient } from './coingecko/client'
import type { Config } from './config'
import { createSecClient } from './sec/client'
import { createTickerMap } from './ticker-map/service'
import type { Fetch } from './upstream'

/**
 * The live sources that more than one feature reads. They are made once, so the features share the SEC pacing, the SEC
 * and Coingecko caches and the ticker map.
 */
export function createLiveSources(config: Config, fetchImpl: Fetch = fetch) {
  return {
    sec: createSecClient(config, fetchImpl),
    tickerMap: createTickerMap(config, createCoingeckoClient(config, fetchImpl)),
  }
}

export type LiveSources = ReturnType<typeof createLiveSources>
