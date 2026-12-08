import { Button } from 'heroui-native/button'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type AfterHoursUiActionsProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the button does not flash the wrong label. */
  followLoaded: boolean
  onToggleFollow: () => void
  onBuy: () => void
  onSell: () => void
}

/** Pinned to the bottom of the story screen, so Follow, Buy and Sell are in reach without a scroll. */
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
      <View className="w-full max-w-content flex-row gap-3 self-center px-4 py-3">
        <Button
          accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
          className="flex-2"
          isDisabled={!followLoaded}
          onPress={onToggleFollow}
          testID="follow-button"
          variant={isFollowed ? 'outline' : 'primary'}
        >
          {isFollowed ? 'Following' : `Follow ${ticker}`}
        </Button>
        <Button className="flex-1" onPress={onBuy} testID="buy-button">
          Buy
        </Button>
        <Button className="flex-1" onPress={onSell} testID="sell-button" variant="outline">
          Sell
        </Button>
      </View>
    </View>
  )
}
