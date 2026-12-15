import { tickerKey } from '@angler-pocket/shared'
import { deriveTicker, ISSUER_RULES } from '../../../src/ticker-map/rules'
import type { TokenizedCoin } from '../../../src/ticker-map/build'

type TickerMapSample = TokenizedCoin & { solanaMint: string | null }

/** Coins that cannot be mapped are kept in small number: a test needs the kinds, not every one. */
const AMBIGUOUS_SAMPLES = 3

/**
 * The coins that the ticker map tests read, picked from Coingecko data: the first coin of each issuer structure, the
 * first share class, the first coins that cannot be mapped, the first coin without a Solana mint, and every token of the
 * ticker that has the most tokens (so a test can see several tokens for one ticker).
 */
export function pickTickerSamples(
  coins: readonly TokenizedCoin[],
  solanaMints: ReadonlyMap<string, string>,
): TickerMapSample[] {
  const mapped = coins.flatMap((coin) => {
    const derivation = deriveTicker(coin)
    return solanaMints.has(coin.id) && derivation.ok ? [{ coin, ...derivation }] : []
  })

  const picked = new Map<string, TokenizedCoin>()
  const add = (coin: TokenizedCoin | undefined) => coin && picked.set(coin.id, coin)

  for (const rule of ISSUER_RULES) add(mapped.find((entry) => entry.issuer === rule.issuer)?.coin)
  add(mapped.find((entry) => entry.ticker.includes('.'))?.coin)
  coins
    .filter((coin) => solanaMints.has(coin.id) && !deriveTicker(coin).ok)
    .slice(0, AMBIGUOUS_SAMPLES)
    .forEach(add)
  add(coins.find((coin) => !solanaMints.has(coin.id)))

  const byKey = new Map<string, typeof mapped>()
  for (const entry of mapped) {
    const key = tickerKey(entry.ticker)
    byKey.set(key, [...(byKey.get(key) ?? []), entry])
  }
  const [mostShared] = [...byKey].sort(([a, rowsA], [b, rowsB]) => rowsB.length - rowsA.length || a.localeCompare(b))
  mostShared?.[1].forEach((entry) => add(entry.coin))

  return [...picked.values()].map((coin) => ({ ...coin, solanaMint: solanaMints.get(coin.id) ?? null }))
}
