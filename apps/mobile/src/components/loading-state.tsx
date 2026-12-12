import { ActivityIndicator, View } from 'react-native'

import { Text } from '@/components/text'

export function LoadingState({ label }: { label: string }) {
  return (
    <View accessibilityLabel={label} className="items-center gap-3 py-16">
      <ActivityIndicator />
      <Text className="text-label text-app-muted">{label}</Text>
    </View>
  )
}
