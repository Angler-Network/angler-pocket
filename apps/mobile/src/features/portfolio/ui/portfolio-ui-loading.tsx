import { ActivityIndicator, View } from 'react-native'

import { Text } from '@/components/text'

export function PortfolioUiLoading() {
  return (
    <View accessibilityLabel="Loading portfolio" className="items-center gap-3 py-16">
      <ActivityIndicator />
      <Text className="text-sm text-app-muted">Loading portfolio</Text>
    </View>
  )
}
