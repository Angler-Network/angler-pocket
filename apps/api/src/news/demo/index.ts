import type { NewsDeps } from '../service'
import { loadDataset } from './load'
import { createDemoMarket } from './market'
import { createDemoNewsSource } from './news-source'
import { fixturesDir } from './schema'

export function createDemoDeps(dir = fixturesDir, now: () => Date = () => new Date()): NewsDeps {
  const data = loadDataset(dir)
  return { source: createDemoNewsSource(data, now), market: createDemoMarket(data, now) }
}

/** Stablecoin mints that the recorder found in Coingecko categories; live mode skips news matching for them too. */
export function recordedStablecoinMints(dir = fixturesDir): Set<string> {
  const mints = loadDataset(dir)
    .tokens.filter((token) => token.stablecoin)
    .flatMap((token) => (token.mint === null ? [] : [token.mint]))
  return new Set(mints)
}
