import { Button } from '@/components/ui/button'
import { Switch } from 'heroui-native/switch'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/data/card'
import { TableRow } from '@/components/ui/data/table'
import { Text } from '@/components/ui/text'
import { alerts } from '@/config'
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
  /** "Following 2 wallets"; null when no wallet is followed. */
  walletsStatus: string | null
  busy: boolean
  enabled: boolean
  notice: AlertsNotice | null
  onOpenSettings: () => void
  onSendTest: () => void
  onToggle: (enabled: boolean) => void
}

export function AlertsUiSettings({
  status,
  walletsStatus,
  busy,
  enabled,
  notice,
  onOpenSettings,
  onSendTest,
  onToggle,
}: AlertsUiSettingsProps) {
  return (
    <Card>
      <CardHeader title="Alerts" />
      <TableRow>
        <View className="flex-1 gap-0.5">
          <Text className="text-label" weight="semibold">
            After-hours alerts
          </Text>
          <Text className="text-caption text-app-muted">
            {`News on stocks you follow or hold, with the move on Solana. The app checks in the background about every ${alerts.pollMinutes} minutes, so an alert can come that late.`}
          </Text>
          <Text className="text-caption text-app-muted" testID="following-status">
            {status}
          </Text>
          {walletsStatus === null ? null : (
            <Text className="text-caption text-app-muted" testID="following-wallets-status">
              {walletsStatus}
            </Text>
          )}
        </View>
        <Switch isDisabled={busy} isSelected={enabled} onSelectedChange={onToggle} testID="alerts-switch" />
      </TableRow>
      <View className="gap-3 px-4 py-3">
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
      </View>
    </Card>
  )
}
