import { SMART_WALLET_MIN_NOTES_FOR_RATE, type SmartWallet, type SmartWalletNote } from '@angler-pocket/shared'

const PERCENT = 100

/**
 * The wallets as the API ranks them (by rate, then by notes): the order is kept. Likely market makers and bots are left
 * out unless the user asks for them.
 */
export function visibleWallets(wallets: readonly SmartWallet[], showMarketMakers: boolean): SmartWallet[] {
  return showMarketMakers ? [...wallets] : wallets.filter((wallet) => !wallet.likelyMarketMaker)
}

export function hiddenCount(wallets: readonly SmartWallet[]): number {
  return wallets.filter((wallet) => wallet.likelyMarketMaker).length
}

/** The rate in percent, only from SMART_WALLET_MIN_NOTES_FOR_RATE notes: a rate of two notes would say nothing. */
export function rateText(wallet: Pick<SmartWallet, 'n' | 'rate'>): string | null {
  if (wallet.n < SMART_WALLET_MIN_NOTES_FOR_RATE || wallet.rate === null) return null
  return `${Math.round(wallet.rate * PERCENT)}%`
}

export function boughtLine(n: number): string {
  return `Bought before the news ${n} ${n === 1 ? 'time' : 'times'}`
}

/** "Price followed 3 of 5", with " · 60%" from enough notes. */
export function followedLine(wallet: Pick<SmartWallet, 'k' | 'n' | 'rate'>): string {
  const rate = rateText(wallet)
  return `Price followed ${wallet.k} of ${wallet.n}${rate === null ? '' : ` · ${rate}`}`
}

/** The notes of a wallet, the newest first. */
export function newestFirst(notes: readonly SmartWalletNote[]): SmartWalletNote[] {
  return [...notes].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}
