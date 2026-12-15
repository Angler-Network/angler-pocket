import type { DemoToken } from '../../../src/demo/schema'
import type { MarketCoin, Platforms } from '../reads/coingecko'
import { RECORDER } from '../config'

/** The Solana mint of any coin that has one, home chain or not. */
export function solanaMint(platforms: Platforms | undefined): string | null {
  return platforms?.[RECORDER.solanaPlatform] ?? null
}

/**
 * The mint of a coin whose home is Solana, or null. Coingecko lists the home chain first, so a coin that lists another
 * chain first is a bridged copy of it. A coin without any chain is native: only a known native coin has a mint.
 */
export function homeMint(coinId: string, platforms: Platforms | undefined): string | null {
  if (platforms === undefined) return null
  const [home] = Object.keys(platforms)
  if (home === undefined) return RECORDER.nativeCoinMints[coinId] ?? null
  return home === RECORDER.solanaPlatform ? solanaMint(platforms) : null
}

export type Candidate = { coin: MarketCoin; mint: string }

/**
 * The top coins by market cap that are a token of their own: not in an excluded category, home on Solana, one coin per
 * symbol. News is looked up for these in order.
 */
export function pickCandidates(
  ecosystem: MarketCoin[],
  excludedIds: ReadonlySet<string>,
  platformsById: ReadonlyMap<string, Platforms>,
  limit: number,
): Candidate[] {
  const seen = new Set<string>()
  const candidates: Candidate[] = []
  const byMarketCap = [...ecosystem].sort((a, b) => (b.market_cap ?? 0) - (a.market_cap ?? 0))
  for (const coin of byMarketCap) {
    const symbol = coin.symbol.toUpperCase()
    const mint = excludedIds.has(coin.id) ? null : homeMint(coin.id, platformsById.get(coin.id))
    if (mint === null || !RECORDER.symbolPattern.test(symbol) || seen.has(symbol)) continue
    seen.add(symbol)
    candidates.push({ coin, mint })
    if (candidates.length === limit) break
  }
  return candidates
}

export function toDemoToken(coin: MarketCoin, mint: string, stablecoin: boolean): DemoToken {
  return { symbol: coin.symbol.toUpperCase(), name: coin.name, mint, stablecoin }
}
