import type { DemoDataset } from '../../demo/load'
import type { DemoToken } from '../../demo/schema'
import type { Company } from '../names-company'
import type { PortfolioMarket } from '../../demo/portfolio-market'
import { HOURLY_TIMEFRAME, hourlySeries } from '../coingecko-market'
import type { Market } from '../market'

/**
 * Prices from the recorded candles, read like live prices; tokens from the manifest. Candles and news keep their recorded
 * times, so the price at an article is the price that was recorded at that time.
 */
export function createDemoMarket(
  data: DemoDataset,
  stocks: readonly DemoToken[],
  candles: PortfolioMarket['candles'],
  companyOf: (mint: string) => Company | undefined,
): Market {
  return {
    prices: { series: async ({ mint }) => hourlySeries(await candles(mint, HOURLY_TIMEFRAME)) },
    tokens: {
      byMint(mint) {
        const token = [...data.tokens, ...stocks].find((entry) => entry.mint === mint)
        const company = companyOf(mint)
        return Promise.resolve(
          token ? { mint, symbol: token.symbol, stablecoin: token.stablecoin, ...(company ? { company } : {}) } : null,
        )
      },
    },
  }
}
