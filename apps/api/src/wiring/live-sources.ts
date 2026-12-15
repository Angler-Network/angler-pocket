import { createCoingeckoClient } from '../coingecko/client'
import { createRwaReference } from '../ticker-map/reference-prices'
import { createStablecoinMints } from '../coingecko/stablecoins'
import { withOrigin } from '../coingecko/usage'
import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { createSecClient } from '../sec/client'
import { createTickerMap } from '../ticker-map/service'
import type { Fetch } from '../core/upstream'
import { MS_PER_SECOND } from '../core/time'

/**
 * The live sources that more than one feature reads. They are made once, so the features share the SEC pacing, the SEC
 * and Coingecko caches, the ticker map, the all-venue reference prices that read it, and the one read of the Solana mints
 * (a large list) that the ticker map and the stablecoin set both need. That list is kept for the time of the ticker map (`TICKER_MAP_TTL_SECONDS`), served stale
 * while it is read again and when the read fails.
 */
export function createLiveSources(config: Config, fetchImpl: Fetch = fetch) {
  const client = createCoingeckoClient(config, fetchImpl)
  const mints = createRefreshing({
    label: 'Solana mints',
    ttlMs: config.tickerMap.ttlSeconds * MS_PER_SECOND,
    build: () => withOrigin('solana-mints', () => client.solanaMints()),
  })
  const shared = { ...client, solanaMints: () => mints.get() }
  const tickerMap = createTickerMap(config, shared)
  return {
    sec: createSecClient(config, fetchImpl),
    tickerMap,
    reference: createRwaReference(config, client, tickerMap),
    stablecoins: createStablecoinMints(config, shared),
  }
}

export type LiveSources = ReturnType<typeof createLiveSources>
