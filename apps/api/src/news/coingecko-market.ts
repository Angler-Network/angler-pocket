import type { CoingeckoData } from '../coingecko'
import { UpstreamError } from '../upstream'
import type { Market } from './market'

const MS_PER_SECOND = 1000

/**
 * Live prices and tokens from the Coingecko module. Coingecko is keyed by mint, so a symbol alone cannot be
 * resolved: `bySymbol` is unknown and a symbols feed has no price reaction until a mint resolver exists.
 */
export function createCoingeckoNewsMarket(
  { market, priceHistory }: CoingeckoData,
  stablecoinMints: ReadonlySet<string>,
): Market {
  return {
    prices: {
      priceAt: ({ mint }, at) =>
        mint === null ? Promise.resolve(null) : priceHistory.priceAt(mint, Math.floor(at.getTime() / MS_PER_SECOND)),
      async priceNow({ mint }) {
        if (mint === null) return null
        return (await market.snapshots([mint])).get(mint)?.priceUsd ?? null
      },
    },
    tokens: {
      bySymbol: () => Promise.resolve(null),
      async byMint(mint) {
        const snapshots = await market.snapshots([mint])
        if (!snapshots.has(mint)) throw new UpstreamError('coingecko', 'token lookup failed')
        const symbol = snapshots.get(mint)?.symbol
        if (!symbol) return null
        return { symbol: symbol.toUpperCase(), mint, stablecoin: stablecoinMints.has(mint) }
      },
    },
  }
}
