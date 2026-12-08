import { Button } from 'heroui-native/button'
import { View } from 'react-native'

import { Text } from '@/components/text'

type AfterHoursUiActionsProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the button does not flash the wrong label. */
  followLoaded: boolean
  onToggleFollow: () => void
}

export function AfterHoursUiActions({ followLoaded, isFollowed, onToggleFollow, ticker }: AfterHoursUiActionsProps) {
  return (
    <View className="gap-3">
      <Button
        accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
        isDisabled={!followLoaded}
        onPress={onToggleFollow}
        size="lg"
        variant={isFollowed ? 'outline' : 'primary'}
      >
        {isFollowed ? 'Following' : `Follow ${ticker}`}
      </Button>
      <View className="flex-row gap-3">
        <Button className="flex-1" isDisabled size="lg" variant="outline">
          Buy
        </Button>
        <Button className="flex-1" isDisabled size="lg" variant="outline">
          Sell
        </Button>
      </View>
      <Text className="text-center text-xs text-app-faint">Buy and sell are coming soon.</Text>
    </View>
  )
}
