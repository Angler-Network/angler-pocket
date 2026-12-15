import type { Config } from '../../../src/core/config'
import type { RawBalance } from '../../../src/core/token-types'
import { createBalanceReader } from '../../../src/solana/balances'
import { retryingFetch } from '../retry'

export function createChainReader(config: Config) {
  return createBalanceReader(
    { url: config.solanaRpcUrl, timeoutMs: config.rpcTimeoutMs },
    retryingFetch(config.rpcTimeoutMs),
  )
}

/** The balances of the wallet that are above zero, read from the chain with the same reader as live mode. */
export async function readHeldBalances(
  reader: ReturnType<typeof createChainReader>,
  wallet: string,
): Promise<RawBalance[]> {
  const totals = new Map<string, number>()
  for (const { mint, amount } of await reader.read(wallet)) {
    if (amount > 0) totals.set(mint, (totals.get(mint) ?? 0) + amount)
  }
  return [...totals].map(([mint, amount]) => ({ mint, amount }))
}
