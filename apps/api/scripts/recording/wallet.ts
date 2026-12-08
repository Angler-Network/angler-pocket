import type { Config } from '../../src/config'
import type { RawBalance } from '../../src/portfolio/types'
import { createBalanceReader } from '../../src/solana/balances'
import { RECORDER } from './config'
import type { Platforms } from './coingecko'

/** The balances of the wallet that are above zero, read from the chain with the same reader as live mode. */
export async function readHeldBalances(config: Config, wallet: string): Promise<RawBalance[]> {
  const reader = createBalanceReader({ url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs }, fetch)
  const totals = new Map<string, number>()
  for (const { mint, amount } of await reader.read(wallet)) {
    if (amount > 0) totals.set(mint, (totals.get(mint) ?? 0) + amount)
  }
  return [...totals].map(([mint, amount]) => ({ mint, amount }))
}

/** The Coingecko coin of each Solana mint. The first coin that lists a mint keeps it. */
export function coinIdsByMint(platforms: ReadonlyMap<string, Platforms>): Map<string, string> {
  const ids = new Map<string, string>()
  for (const [id, chains] of platforms) {
    const mint = chains[RECORDER.solanaPlatform]
    if (mint !== undefined && !ids.has(mint)) ids.set(mint, id)
  }
  for (const [id, mint] of Object.entries(RECORDER.nativeCoinMints)) ids.set(mint, id)
  return ids
}
