import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type MarketsUiStatusBackdropProps = {
  /** True once the board is scrolled: rows would otherwise run under the clock and icons of the status bar. */
  shown: boolean
}

/**
 * A strip in the panel colour behind the status bar, over the scrolling board. At rest the header's gradient runs up
 * under the status bar, so the strip shows only once the board moves.
 */
export function MarketsUiStatusBackdrop({ shown }: MarketsUiStatusBackdropProps) {
  const { top } = useSafeAreaInsets()
  if (!shown) return null

  return (
    <View
      className="absolute inset-x-0 top-0 bg-app-panel"
      pointerEvents="none"
      style={{ height: top }}
      testID="status-backdrop"
    />
  )
}
