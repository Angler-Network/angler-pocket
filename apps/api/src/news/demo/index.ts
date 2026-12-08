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
