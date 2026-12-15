import { Switch } from 'heroui-native/switch'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'

type SmartWalletsUiMakerSwitchProps = {
  shown: boolean
  /** How many wallets the switch is holding back; the line says so while it is off. */
  hidden: number
  onChange: (shown: boolean) => void
}

export function SmartWalletsUiMakerSwitch({ hidden, onChange, shown }: SmartWalletsUiMakerSwitchProps) {
  return (
    <View className="flex-row items-center gap-3 px-4 pb-3">
      <View className="flex-1">
        <Text className="text-label" weight="medium">
          Show likely market makers or bots
        </Text>
        {shown || hidden === 0 ? null : <Text className="text-caption text-app-muted">{`${hidden} hidden`}</Text>}
      </View>
      <Switch isSelected={shown} onSelectedChange={onChange} testID="show-market-makers-switch" />
    </View>
  )
}
