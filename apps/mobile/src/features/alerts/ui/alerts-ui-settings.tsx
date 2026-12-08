import { Button } from 'heroui-native/button'
import { Switch } from 'heroui-native/switch'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import type { AlertsNotice } from '@/features/alerts/data-access/use-alerts-setting'

const noticeText: Record<AlertsNotice, string> = {
  blocked: 'Allow notifications for Angler Pocket in the system settings, and connect a wallet first.',
  unavailable: 'This phone does not run background checks for the app right now. Check the battery settings.',
  failed: 'That did not work. Check your connection and try again.',
  test_sent: 'Test alert sent. Look at your notifications.',
  test_none: 'No news yet, so there is nothing to alert on.',
}

type AlertsUiSettingsProps = {
  busy: boolean
  canEnable: boolean
  enabled: boolean
  notice: AlertsNotice | null
  onSendTest: () => void
  onToggle: (enabled: boolean) => void
}

export function AlertsUiSettings({ busy, canEnable, enabled, notice, onSendTest, onToggle }: AlertsUiSettingsProps) {
  return (
    <Card className="gap-4 p-4">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <Text weight="medium">News alerts</Text>
          <Text className="text-sm text-app-muted">
            A notification when news about a token you hold arrives, with its price move. Also for news about a stock
            you follow or hold that comes out while its market is closed.
          </Text>
        </View>
        <Switch isDisabled={busy || (!enabled && !canEnable)} isSelected={enabled} onSelectedChange={onToggle} />
      </View>
      {canEnable ? null : <Text className="text-sm text-app-muted">Connect a wallet to turn alerts on.</Text>}
      <Button isDisabled={busy || !canEnable} onPress={onSendTest} variant="outline">
        Send test alert
      </Button>
      {notice === null ? null : <Text className="text-sm text-app-muted">{noticeText[notice]}</Text>}
    </Card>
  )
}
