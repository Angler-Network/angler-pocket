import type { ErrorBoundaryProps } from 'expo-router'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { Card } from '@/components/ui/data/card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import { Text } from '@/components/ui/text'

/**
 * What a screen shows when it throws while it draws: the error tile of the app and one Try again, which draws the screen
 * again. The error itself is not shown: it is a bug of the app, not something the user can act on. It is drawn outside the
 * providers of the app (the root layout may be what threw), so it uses plain views and no HeroUI button.
 */
export function ShellUiErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { top } = useSafeAreaInsets()
  return (
    <View className="flex-1 items-center justify-center bg-app-panel px-4" style={{ paddingTop: top }}>
      <Card className="w-full max-w-content">
        <StateFrame
          framed={false}
          action={
            <Pressable
              accessibilityRole="button"
              className="h-12 items-center justify-center rounded-control border border-app-hairline active:bg-app-chip"
              onPress={() => void retry()}
            >
              <Text weight="semibold">Try again</Text>
            </Pressable>
          }
          description="The app hit a problem drawing this screen. Try again, or restart the app."
          icon="alert-circle-outline"
          title="Something went wrong"
          tone="danger"
        />
      </Card>
    </View>
  )
}
