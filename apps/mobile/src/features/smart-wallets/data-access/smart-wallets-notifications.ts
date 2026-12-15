import type { SmartWalletNote, WalletBuy } from '@angler-pocket/shared'

import { scheduleOnAlertsChannel } from '@/features/alerts/data-access/poll/alerts-notifications'
import {
  type NotificationContent,
  toNotificationSubtitle,
} from '@/features/alerts/util/notification/alert-notification'
import {
  toBuyContent,
  toNewsAfterBuyContent,
  toWalletSummaryContent,
} from '@/features/smart-wallets/util/smart-wallet-notification'

const SUMMARY_IDENTIFIER = 'smart-wallets-summary'
const SAMPLE_IDENTIFIER = 'smart-wallets-sample'

// The identifier is fixed by the buy: showing the same one twice replaces it instead of stacking.
const schedule = (identifier: string, content: NotificationContent, isTest = false) =>
  scheduleOnAlertsChannel(identifier, { ...content, ...toNotificationSubtitle(isTest) })

export const presentWalletBuy = (buy: WalletBuy) => schedule(`smart-wallet-buy-${buy.signature}`, toBuyContent(buy))

export async function presentWalletNews(buy: WalletBuy): Promise<void> {
  const content = toNewsAfterBuyContent(buy)
  if (content !== null) await schedule(`smart-wallet-news-${buy.signature}-${buy.news?.id ?? ''}`, content)
}

export async function presentWalletSummary(count: number): Promise<void> {
  await scheduleOnAlertsChannel(SUMMARY_IDENTIFIER, toWalletSummaryContent(count))
}

/** The sample alert of a follow: made from a note of the wallet and labeled "Test alert". It touches no state of the poll. */
export const presentWalletSample = (wallet: string, note: SmartWalletNote) =>
  schedule(
    SAMPLE_IDENTIFIER,
    toBuyContent({ wallet, mint: note.mint, symbol: note.symbol, amountUsd: note.netUsd }),
    true,
  )
