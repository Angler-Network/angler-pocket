import type { SmartWallet } from '@angler-pocket/shared'
import { useCallback, useState } from 'react'

import { requestAlertPermission } from '@/features/alerts/data-access/poll/alerts-notifications'

import { newestFirst } from '../util/wallet-list'
import { presentWalletSample } from './smart-wallets-notifications'

/** `none`: the wallet has no note to build the sample from; `blocked`: the notifications are not allowed. */
export type SampleOutcome = 'sent' | 'none' | 'blocked' | 'failed'

/**
 * The sample alert of a follow: a local notification built from the latest note of the wallet. It is a test, so it does
 * not touch what the background poll remembers.
 */
export function useWalletSample(wallet: SmartWallet | undefined) {
  const [busy, setBusy] = useState(false)

  const send = useCallback(async (): Promise<SampleOutcome> => {
    const note = newestFirst(wallet?.notes ?? [])[0]
    if (wallet === undefined || note === undefined) return 'none'
    setBusy(true)
    try {
      if (!(await requestAlertPermission())) return 'blocked'
      await presentWalletSample(wallet.wallet, note)
      return 'sent'
    } catch {
      return 'failed'
    } finally {
      setBusy(false)
    }
  }, [wallet])

  return { busy, send }
}
