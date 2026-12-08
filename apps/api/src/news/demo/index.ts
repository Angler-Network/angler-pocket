import type { NewsDeps } from '../service'
import { loadDataset } from '../../demo/load'
import { fixturesDir } from '../../demo/schema'
import { createDemoPortfolioMarket } from '../../demo/portfolio-market'
import { createDemoMarket } from './market'
import { createDemoNewsSource } from './news-source'

export function createDemoDeps(dir = fixturesDir, now: () => Date = () => new Date()): NewsDeps {
  const data = loadDataset(dir)
  return {
    source: createDemoNewsSource(data, now),
    market: createDemoMarket(data, createDemoPortfolioMarket(data, now).candles),
  }
}

/** Stablecoin mints that the recorder found in Coingecko categories; live mode skips news matching for them too. */
export function recordedStablecoinMints(dir = fixturesDir): Set<string> {
  return new Set(
    loadDataset(dir)
      .tokens.filter((token) => token.stablecoin)
      .map((token) => token.mint),
  )
}

/** The tokens of the recording. Until demo portfolios exist, a demo wallet holds all of them. */
export function recordedTokens(dir = fixturesDir): { mint: string; symbol: string }[] {
  return loadDataset(dir).tokens.map(({ mint, symbol }) => ({ mint, symbol }))
}
