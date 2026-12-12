import { View } from 'react-native'

import { board } from '@/config'

/** The board before the first answer: the shape of the rows, never a blank panel. */
export function MarketsUiSkeleton() {
  return (
    <View accessibilityLabel="Loading stocks" testID="board-skeleton">
      {Array.from({ length: board.skeletonRows }, (_, index) => (
        <View className="h-17 flex-row items-center gap-3 border-b border-app-hairline px-4" key={index}>
          <View className="size-9 rounded-full bg-app-chip" />
          <View className="flex-1 gap-2">
            <View className="h-4 w-16 rounded-control bg-app-chip" />
            <View className="h-3 w-32 rounded-control bg-app-chip" />
          </View>
          <View className="h-7 w-16 rounded-control bg-app-chip" />
          <View className="items-end gap-2">
            <View className="h-4 w-16 rounded-control bg-app-chip" />
            <View className="h-4 w-12 rounded-control bg-app-chip" />
          </View>
        </View>
      ))}
    </View>
  )
}
