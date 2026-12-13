import { Button } from '@/components/button'
import { Switch } from 'heroui-native/switch'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import type { AlertsNotice } from '@/features/alerts/data-access/use-alerts-setting'

const noticeText: Record<AlertsNotice, string> = {
  blocked: 'Allow notifications for Angler Pocket in the system settings.',
  unavailable: 'This phone does not run background checks for the app right now. Check the battery settings.',
  failed: 'That did not work. Check your connection and try again.',
  test_sent: 'Test alert sent. Look at your notifications.',
  test_none: 'No news yet, so there is nothing to alert on.',
  test_unloaded: 'The news did not load, so no test alert was sent. Try again in a moment.',
}

type AlertsUiSettingsProps = {
  /** "Following 2 stocks · last checked 21:05". */
  status: string
  busy: boolean
  enabled: boolean
  notice: AlertsNotice | null
  onOpenSettings: () => void
  onSendTest: () => void
  onToggle: (enabled: boolean) => void
}

export function AlertsUiSettings({
  status,
  busy,
  enabled,
  notice,
  onOpenSettings,
  onSendTest,
  onToggle,
}: AlertsUiSettingsProps) {
  return (
    <Card className="gap-4 p-4">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <Text weight="medium">After-hours alerts</Text>
          <Text className="text-label text-app-muted">News on stocks you follow or hold, with the move on Solana.</Text>
          <Text className="text-label text-app-muted" testID="following-status">
            {status}
          </Text>
        </View>
        <Switch isDisabled={busy} isSelected={enabled} onSelectedChange={onToggle} testID="alerts-switch" />
      </View>
      {/* Above the buttons on purpose: this card starts low on the screen, and a line under the buttons hides behind the tab bar. */}
      {notice === null ? null : <Text className="text-label text-app-muted">{noticeText[notice]}</Text>}
      {notice === 'blocked' ? (
        <Button onPress={onOpenSettings} variant="outline">
          Open settings
        </Button>
      ) : null}
      <Button isDisabled={busy} onPress={onSendTest} testID="send-test-alert" variant="outline">
        Send test alert
      </Button>
    </Card>
  )
}
