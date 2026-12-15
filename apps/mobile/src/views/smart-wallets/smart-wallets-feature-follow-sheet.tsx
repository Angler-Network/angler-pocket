import type { SmartWallet } from '@angler-pocket/shared'
import { useState } from 'react'
import { Linking } from 'react-native'

import { alerts as alertsConfig } from '@/config'
import { useAlertsSetting } from '@/views/alerts/use-alerts-setting'
import { AlertsUiFollowSheet, type FollowSheetCopy } from '@/features/alerts/ui/alerts-ui-follow-sheet'
import { followNoticeText } from '@/features/alerts/util/follow-notice'
import { useCloseOnRouteChange } from '@/platform/shell/use-close-on-route-change'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { shortAddress } from '@/lib/format/short-address'

import { type SampleOutcome, useWalletSample } from '../../features/smart-wallets/data-access/use-wallet-sample'

const SAMPLE_TEXT: Record<SampleOutcome, string> = {
  sent: 'Sample alert sent. Look at your notifications.',
  none: 'This wallet has no note yet, so there is nothing to build a sample from.',
  blocked: 'Allow notifications for Angler Pocket in the system settings.',
  failed: 'That did not work. Try again.',
}

const walletCopy = (wallet: string): FollowSheetCopy => ({
  askTitle: `Get an alert when ${shortAddress(wallet)} buys?`,
  askText: `The app checks about every ${alertsConfig.pollMinutes} minutes and alerts you when this wallet buys a token, and when news about that token comes out after.`,
  onText: `The app checks about every ${alertsConfig.pollMinutes} minutes. An alert can come that late after a wallet you follow buys, or after news about what it bought.`,
})

type SmartWalletsFeatureFollowSheetProps = {
  /** The wallet that was just followed. */
  wallet: SmartWallet
  onClose: () => void
}

/** After a follow: the question of alerts while they are off, then "Alerts are on" with a sample alert and Done. */
export function SmartWalletsFeatureFollowSheet({ onClose, wallet }: SmartWalletsFeatureFollowSheetProps) {
  const { connectedAddress } = useActiveWallet()
  const alerts = useAlertsSetting(connectedAddress)
  const sample = useWalletSample(wallet)
  const [sampleOutcome, setSampleOutcome] = useState<SampleOutcome | null>(null)
  useCloseOnRouteChange(true, onClose)

  return (
    <AlertsUiFollowSheet
      blocked={alerts.notice === 'blocked'}
      busy={alerts.busy || sample.busy}
      copy={walletCopy(wallet.wallet)}
      enabled={alerts.enabled}
      notice={sampleOutcome === null ? followNoticeText(alerts.notice) : SAMPLE_TEXT[sampleOutcome]}
      onAllow={() => void alerts.setEnabled(true)}
      onClose={onClose}
      onOpenSettings={() => void Linking.openSettings()}
      // The sample is in the notifications: the sheet gets out of the way, so a tap on it opens the token, not a sheet.
      onSendSample={() =>
        void sample.send().then((outcome) => {
          if (outcome === 'sent') onClose()
          else setSampleOutcome(outcome)
        })
      }
    />
  )
}
