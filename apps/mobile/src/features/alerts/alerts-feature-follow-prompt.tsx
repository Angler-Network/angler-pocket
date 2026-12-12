import { Linking } from 'react-native'

import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

import { useFollowAlertsPrompt } from './data-access/follow-alerts-prompt'
import { useAlertsSetting } from './data-access/use-alerts-setting'
import { AlertsUiFollowSheet } from './ui/alerts-ui-follow-sheet'

/** The sheet that the first Follow opens; it lives at the root so it shows over the screen that was followed from. */
export function AlertsFeatureFollowPrompt() {
  const { close, ticker } = useFollowAlertsPrompt()
  const { connectedAddress: address } = useActiveWallet()
  const alerts = useAlertsSetting(address)

  if (ticker === null) return null
  return (
    <AlertsUiFollowSheet
      busy={alerts.busy}
      enabled={alerts.enabled}
      notice={alerts.notice}
      onAllow={() => void alerts.setEnabled(true)}
      onClose={close}
      onOpenSettings={() => void Linking.openSettings()}
      onSendSample={() => void alerts.sendTest()}
      ticker={ticker}
    />
  )
}
