import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { UpstreamError } from '../core/upstream'
import type { CoingeckoClient } from './client'
import { withOrigin } from './usage'
import { MS_PER_SECOND } from '../core/time'

export type StablecoinMints = { has(mint: string): Promise<boolean> }

/**
 * The Solana mints of the coins in the stablecoin categories of Coingecko, read when first asked and kept for a few
 * minutes. After that the last good set is served while a new one is read, and it stays when the read fails: a down
 * Coingecko must not hide the news of every token. A category with no coin (a renamed or mistyped one) is warned about,
 * and a read with no mint at all is a failure, so an empty set is never kept.
 */
export function createStablecoinMints(
  { stablecoins }: Pick<Config, 'stablecoins'>,
  client: Pick<CoingeckoClient, 'categoryCoins' | 'solanaMints'>,
  now: () => number = Date.now,
): StablecoinMints {
  const mints = createRefreshing({
    label: 'stablecoin set',
    ttlMs: stablecoins.ttlSeconds * MS_PER_SECOND,
    now,
    build: async (): Promise<ReadonlySet<string>> => {
      const [lists, solanaMints] = await withOrigin('stablecoins', () =>
        Promise.all([
          Promise.all(stablecoins.categories.map((category) => client.categoryCoins(category))),
          client.solanaMints(),
        ]),
      )
      lists.forEach((coins, i) => {
        if (coins.length === 0)
          console.warn(`stablecoin category ${stablecoins.categories[i]} has no coin on Coingecko`)
      })
      const found = lists.flat().flatMap((coin) => {
        const mint = solanaMints.get(coin.id)
        return mint === undefined ? [] : [mint]
      })
      if (found.length === 0) throw new UpstreamError('coingecko', 'the stablecoin categories have no Solana mint')
      return new Set(found)
    },
  })

  return { has: async (mint) => (await mints.get()).has(mint) }
}
