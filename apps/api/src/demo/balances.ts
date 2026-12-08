import type { BalanceReader } from '../solana/balances'
import type { DemoDataset } from './load'

/** The recorded sample wallet for every wallet, so that demo mode makes no RPC call, like the news demo. */
export function createDemoBalanceReader(data: DemoDataset): BalanceReader {
  return { read: () => Promise.resolve(data.wallet?.balances ?? []) }
}
