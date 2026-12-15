import { Button } from '@/components/ui/button'
import { Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Text } from '@/components/ui/text'

/** What the sheet says: the question while alerts are off, and the offer of a sample once they are on. */
export type FollowSheetCopy = {
  askTitle: string
  askText: string
  onText: string
}

type AlertsUiFollowSheetProps = {
  copy: FollowSheetCopy
  /** Alerts are on: the question has been answered with Allow. */
  enabled: boolean
  busy: boolean
  /** One line under the text, ready to read; null when there is nothing to say. */
  notice: string | null
  /** The notification permission is blocked: the way out is the settings of the phone. */
  blocked: boolean
  onAllow: () => void
  onSendSample: () => void
  onOpenSettings: () => void
  onClose: () => void
}

/** The question the first Follow asks, and after Allow the offer of a sample alert. */
export function AlertsUiFollowSheet({
  blocked,
  busy,
  copy,
  enabled,
  notice,
  onAllow,
  onClose,
  onOpenSettings,
  onSendSample,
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
              {enabled ? 'Alerts are on' : copy.askTitle}
            </Text>
            <Text className="text-body text-app-muted">{enabled ? copy.onText : copy.askText}</Text>
          </View>
          {notice === null ? null : <Text className="text-label text-app-muted">{notice}</Text>}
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
              {blocked ? (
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
