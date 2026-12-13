import { Button } from '@/components/button'
import { Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Text } from '@/components/text'
import { alerts } from '@/config'

import type { AlertsNotice } from '../data-access/use-alerts-setting'

const noticeText: Partial<Record<AlertsNotice, string>> = {
  blocked: 'Allow notifications for Angler Pocket in the system settings.',
  unavailable: 'This phone does not run background checks for the app right now. Check the battery settings.',
  failed: 'That did not work. Check your connection and try again.',
  test_sent: 'Sample alert sent. Look at your notifications.',
  test_none: 'No news yet, so there is nothing to alert on.',
  test_unloaded: 'The news did not load, so no test alert was sent. Try again in a moment.',
}

type AlertsUiFollowSheetProps = {
  ticker: string
  /** Alerts are on: the question has been answered with Allow. */
  enabled: boolean
  busy: boolean
  notice: AlertsNotice | null
  onAllow: () => void
  onSendSample: () => void
  onOpenSettings: () => void
  onClose: () => void
}

/** The question the first Follow asks, and after Allow the offer of a sample alert. */
export function AlertsUiFollowSheet({
  busy,
  enabled,
  notice,
  onAllow,
  onClose,
  onOpenSettings,
  onSendSample,
  ticker,
}: AlertsUiFollowSheetProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable accessibilityLabel="Close" className="flex-1" onPress={onClose} />
        <View
          className="gap-4 rounded-t-card border border-app-hairline bg-app-card px-4 pt-6"
          style={{ paddingBottom: bottom + 16 }}
          testID="follow-alerts-sheet"
        >
          <View className="gap-1">
            <Text className="text-title" weight="semibold">
              {enabled ? 'Alerts are on' : `Get an alert when ${ticker} news breaks after hours?`}
            </Text>
            <Text className="text-body text-app-muted">
              {enabled
                ? `The app checks about every ${alerts.pollMinutes} minutes. An alert can come that late after news about a stock you follow breaks while its market is closed.`
                : `The app checks the news about every ${alerts.pollMinutes} minutes and alerts you when news about it comes out while Wall Street is closed, with its move on Solana.`}
            </Text>
          </View>
          {notice === null ? null : <Text className="text-label text-app-muted">{noticeText[notice] ?? ''}</Text>}
          {enabled ? (
            <>
              <Button isDisabled={busy} onPress={onSendSample} testID="send-sample-alert" variant="outline">
                Send a sample alert
              </Button>
              <Button onPress={onClose} testID="follow-sheet-done">
                Done
              </Button>
            </>
          ) : (
            <>
              {notice === 'blocked' ? (
                <Button onPress={onOpenSettings} variant="outline">
                  Open settings
                </Button>
              ) : (
                <Button isDisabled={busy} onPress={onAllow} testID="follow-alerts-allow">
                  Allow
                </Button>
              )}
              <Button onPress={onClose} testID="follow-alerts-not-now" variant="ghost">
                Not now
              </Button>
            </>
          )}
        </View>
      </View>
    </Modal>
  )
}
