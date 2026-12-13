import { View } from 'react-native'

/** The amber dot of a pool price that is away from the other venues; the stock screen shows the full line. */
export function MarketsUiGapDot() {
  return <View className="size-1.5 rounded-full bg-app-warn" testID="gap-dot" />
}
