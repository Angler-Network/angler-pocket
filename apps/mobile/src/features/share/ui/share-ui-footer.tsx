import type { PropsWithChildren } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** Pinned under the page, above the system navigation bar (three buttons or gesture line), so the action is always in reach. */
export function ShareUiFooter({ children }: PropsWithChildren) {
  const { bottom } = useSafeAreaInsets()

  return (
    <View className="border-t border-app-hairline bg-app-card" style={{ paddingBottom: bottom }}>
      <View className="w-full max-w-content gap-2 self-center px-4 py-3">{children}</View>
    </View>
  )
}
