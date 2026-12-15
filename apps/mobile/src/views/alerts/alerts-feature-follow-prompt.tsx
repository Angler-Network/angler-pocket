import { Linking } from 'react-native'

import { alerts as alertsConfig } from '@/config'
import { useCloseOnRouteChange } from '@/platform/shell/use-close-on-route-change'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

import { useFollowAlertsPrompt } from '../../features/alerts/data-access/follow-alerts-prompt'
import { useAlertsSetting } from './use-alerts-setting'
import { AlertsUiFollowSheet, type FollowSheetCopy } from '../../features/alerts/ui/alerts-ui-follow-sheet'
import { followNoticeText } from '../../features/alerts/util/follow-notice'

const stockCopy = (ticker: string): FollowSheetCopy => ({
  askTitle: `Get an alert when ${ticker} news breaks after hours?`,
  askText: `The app checks the news about every ${alertsConfig.pollMinutes} minutes and alerts you when news about it comes out while Wall Street is closed, with its move on Solana.`,
  onText: `The app checks about every ${alertsConfig.pollMinutes} minutes. An alert can come that late after news about a stock you follow breaks while its market is closed.`,
})

/** The sheet that the first Follow opens; it lives at the root so it shows over the screen that was followed from. */
export function AlertsFeatureFollowPrompt() {
  const { close, ticker } = useFollowAlertsPrompt()
  const { connectedAddress: address } = useActiveWallet()
  const alerts = useAlertsSetting(address)
  useCloseOnRouteChange(ticker !== null, close)

  if (ticker === null) return null
  return (
    <AlertsUiFollowSheet
      blocked={alerts.notice === 'blocked'}
      busy={alerts.busy}
      copy={stockCopy(ticker)}
      enabled={alerts.enabled}
      notice={followNoticeText(alerts.notice)}
      onAllow={() => void alerts.setEnabled(true)}
      onClose={close}
      onOpenSettings={() => void Linking.openSettings()}
      // The sample is in the notifications: the sheet gets out of the way, so a tap on its Buy opens the trade, not a sheet.
      onSendSample={() => void alerts.sendTest().then((outcome) => outcome === 'test_sent' && close())}
    />
  )
}
