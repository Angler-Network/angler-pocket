import { usePathname } from 'expo-router'
import { useEffect, useRef } from 'react'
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
  const pathname = usePathname()
  const openedOn = useRef<string | null>(null)

  // The sheet is a window over the whole app: a route that opens another screen (a tap on an alert, a link) must not
  // leave it on top of that screen.
  useEffect(() => {
    if (ticker === null) {
      openedOn.current = null
    } else if (openedOn.current === null) {
      openedOn.current = pathname
    } else if (openedOn.current !== pathname) {
      close()
    }
  }, [close, pathname, ticker])

  if (ticker === null) return null
  return (
    <AlertsUiFollowSheet
      busy={alerts.busy}
      enabled={alerts.enabled}
      notice={alerts.notice}
      onAllow={() => void alerts.setEnabled(true)}
      onClose={close}
      onOpenSettings={() => void Linking.openSettings()}
      // The sample is in the notifications: the sheet gets out of the way, so a tap on its Buy opens the trade, not a sheet.
      onSendSample={() => void alerts.sendTest().then((outcome) => outcome === 'test_sent' && close())}
      ticker={ticker}
    />
  )
}
