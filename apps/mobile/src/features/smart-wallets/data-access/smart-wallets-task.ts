import { smartWallets } from '@/config'
import { apiClient } from '@/features/api/data-access/api'
import { loadAlertsState } from '@/features/alerts/data-access/alerts-store'
import { notificationsAllowed } from '@/features/alerts/data-access/alerts-notifications'
import { readSignedInWallet } from '@/features/wallet/data-access/signed-in-store'

import { loadActivityState, saveActivityState } from './activity-store'
import { readFollowedWallets } from './follow-store'
import { presentWalletBuy, presentWalletNews, presentWalletSummary } from './smart-wallets-notifications'
import { runSmartWalletsPoll } from './smart-wallets-poll'

/** The step of the background task that watches the wallets the user follows. */
export const pollSmartWallets = () =>
  runSmartWalletsPoll({
    loadAlerts: loadAlertsState,
    loadSignedInWallet: readSignedInWallet,
    notificationsAllowed,
    loadFollowed: readFollowedWallets,
    fetchActivity: (wallets, since) => apiClient.getWalletActivity(wallets, since),
    loadState: loadActivityState,
    saveState: saveActivityState,
    presentBuy: presentWalletBuy,
    presentNews: presentWalletNews,
    presentSummary: presentWalletSummary,
    limits: smartWallets,
  })
