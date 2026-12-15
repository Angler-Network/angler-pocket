import type { WalletBuy } from '@angler-pocket/shared'

import { formatUsdCompact } from '../../../lib/format/format'
import { shortAddress } from '../../../lib/format/short-address'
import { MS_PER_MINUTE } from '../../../lib/format/time-units'

export type WalletNotificationContent = {
  title: string
  body: string
  /** The mint: a tap opens the token screen, like any alert. */
  data: { mint: string }
}

type Bought = Pick<WalletBuy, 'wallet' | 'mint' | 'symbol' | 'amountUsd'>

const symbolOf = ({ mint, symbol }: Pick<WalletBuy, 'mint' | 'symbol'>) => symbol ?? shortAddress(mint)

/** "78cqwR…SaK4 bought $1.20K of NVDAx"; without a price "78cqwR…SaK4 bought NVDAx"; without a symbol the short mint stands in. */
export function toBuyContent(buy: Bought): WalletNotificationContent {
  const amount = buy.amountUsd === null ? '' : ` ${formatUsdCompact(buy.amountUsd)} of`
  return {
    title: `${shortAddress(buy.wallet)} bought${amount} ${symbolOf(buy)}`,
    body: 'A wallet you follow made a buy. Open the token for its price and news.',
    data: { mint: buy.mint },
  }
}

/** The news that came out after a buy, with the minutes between the two. A statement of times, not of what anyone knew. */
export function toNewsAfterBuyContent(buy: WalletBuy): WalletNotificationContent | null {
  if (buy.news === null) return null
  const minutes = Math.max(0, Math.round((Date.parse(buy.news.publishedAt) - Date.parse(buy.at)) / MS_PER_MINUTE))
  return {
    title: `News about ${symbolOf(buy)} came ${minutes} min after ${shortAddress(buy.wallet)} bought`,
    body: buy.news.title,
    data: { mint: buy.mint },
  }
}

/** One notification for the buys and news beyond the per-poll cap. */
export function toWalletSummaryContent(count: number): { title: string; body: string } {
  return {
    title: 'Wallets you follow',
    body: `${count} more ${count === 1 ? 'item' : 'items'}. Open Markets and Wallets to see ${count === 1 ? 'it' : 'them'}.`,
  }
}
