import type { SmartWalletNote, WalletBuy } from '@angler-pocket/shared'
import * as Notifications from 'expo-notifications'

import { alerts } from '@/config'
import { ensureChannel } from '@/features/alerts/data-access/poll/alerts-notifications'
import { toNotificationSubtitle } from '@/features/alerts/util/notification/alert-notification'
import {
  toBuyContent,
  toNewsAfterBuyContent,
  toWalletSummaryContent,
  type WalletNotificationContent,
} from '@/features/smart-wallets/util/smart-wallet-notification'

const SUMMARY_IDENTIFIER = 'smart-wallets-summary'
const SAMPLE_IDENTIFIER = 'smart-wallets-sample'

async function schedule(identifier: string, content: WalletNotificationContent, isTest = false): Promise<void> {
  await ensureChannel()
  await Notifications.scheduleNotificationAsync({
    // Fixed by the buy: showing the same one twice replaces it instead of stacking.
    identifier,
    content: { ...content, ...toNotificationSubtitle(isTest) },
    trigger: { channelId: alerts.channelId },
  })
}

export const presentWalletBuy = (buy: WalletBuy) => schedule(`smart-wallet-buy-${buy.signature}`, toBuyContent(buy))

export async function presentWalletNews(buy: WalletBuy): Promise<void> {
  const content = toNewsAfterBuyContent(buy)
  if (content !== null) await schedule(`smart-wallet-news-${buy.signature}-${buy.news?.id ?? ''}`, content)
}

export async function presentWalletSummary(count: number): Promise<void> {
  await ensureChannel()
  await Notifications.scheduleNotificationAsync({
    identifier: SUMMARY_IDENTIFIER,
    content: toWalletSummaryContent(count),
    trigger: { channelId: alerts.channelId },
  })
}

/** The sample alert of a follow: made from a note of the wallet and labeled "Test alert". It touches no state of the poll. */
export const presentWalletSample = (wallet: string, note: SmartWalletNote) =>
  schedule(
    SAMPLE_IDENTIFIER,
    toBuyContent({ wallet, mint: note.mint, symbol: note.symbol, amountUsd: note.netUsd }),
    true,
  )
