import type { BalanceReader } from '../solana/balances'
import type { DemoDataset } from './load'

/** The recorded balances for the sample wallet; any other wallet is read from the chain as in live mode. */
export function createDemoBalanceReader(data: DemoDataset, chain: BalanceReader): BalanceReader {
  return {
    read: (wallet) => (data.wallet?.wallet === wallet ? Promise.resolve(data.wallet.balances) : chain.read(wallet)),
  }
}
