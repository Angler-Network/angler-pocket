import { Button } from 'heroui-native/button'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

// Follow carries the longest label, so it takes twice the spare width of Buy or Sell.
const FOLLOW_WEIGHT = 2

type AfterHoursUiActionsProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the button does not flash the wrong label. */
  followLoaded: boolean
  onToggleFollow: () => void
  onBuy: () => void
  onSell: () => void
}

/**
 * Pinned to the bottom of the story screen, so Follow, Buy and Sell are in reach without a scroll. Each button is as wide
 * as its label; on a narrow screen or a large font the last one wraps to a second row rather than break a word.
 */
export function AfterHoursUiActions({
  followLoaded,
  isFollowed,
  onBuy,
  onSell,
  onToggleFollow,
  ticker,
}: AfterHoursUiActionsProps) {
  const { bottom } = useSafeAreaInsets()

  return (
    <View className="border-t border-app-hairline bg-app-card" style={{ paddingBottom: bottom }}>
      <View className="w-full max-w-content flex-row flex-wrap gap-3 self-center px-4 py-3">
        <Button
          accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
          isDisabled={!followLoaded}
          onPress={onToggleFollow}
          size="lg"
          style={{ flexGrow: FOLLOW_WEIGHT, flexShrink: 0 }}
          testID="follow-button"
          variant={isFollowed ? 'outline' : 'primary'}
        >
          {isFollowed ? 'Following' : `Follow ${ticker}`}
        </Button>
        <Button className="shrink-0 grow" onPress={onBuy} size="lg" testID="buy-button">
          Buy
        </Button>
        <Button className="shrink-0 grow" onPress={onSell} size="lg" testID="sell-button" variant="outline">
          Sell
        </Button>
      </View>
    </View>
  )
}
