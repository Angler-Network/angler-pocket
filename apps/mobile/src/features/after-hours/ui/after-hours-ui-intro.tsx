import { View } from 'react-native'

import { DemoChip } from '@/components/demo-chip'
import { Text } from '@/components/text'

export function AfterHoursUiIntro({ isDemo }: { isDemo: boolean }) {
  return (
    <View className="flex-row items-start justify-between gap-3 px-1">
      <Text className="flex-1 text-sm text-app-muted">
        News about listed stocks that came out while their exchange was closed, and what the stock token did on Solana.
      </Text>
      {isDemo ? <DemoChip /> : null}
    </View>
  )
}
