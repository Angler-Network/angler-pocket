import type { NewsDeps } from '../../news/service'
import { loadDataset } from '../load'
import { fixturesDir } from '../schema'
import { createDemoPortfolioMarket } from '../portfolio-market'
import { createDemoMarket } from './demo-market'
import { createDemoNewsSource } from './news-source'
import { loadDemoStocks } from './stocks'

/** `stockImportance` is the importance given to the recorded news of the tokenized stocks, which have no score of their own. */
export function createDemoDeps(stockImportance: number, dir = fixturesDir): NewsDeps {
  const data = loadDataset(dir)
  const stocks = loadDemoStocks(dir, stockImportance)
  return {
    now: () => data.recordedAt,
    source: createDemoNewsSource(data, stocks),
    market: createDemoMarket(data, stocks.tokens, createDemoPortfolioMarket(data).candles, stocks.companyOf),
  }
}
