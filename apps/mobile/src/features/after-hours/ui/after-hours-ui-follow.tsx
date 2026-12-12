import { Pressable } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'

type AfterHoursUiFollowProps = {
  ticker: string
  isFollowed: boolean
  /** False until the saved list has loaded, so the control does not flash the wrong state. */
  loaded: boolean
  onToggle: () => void
}

/** Follow, in the app bar of the stock screen. */
export function AfterHoursUiFollow({ isFollowed, loaded, onToggle, ticker }: AfterHoursUiFollowProps) {
  return (
    <Pressable
      accessibilityLabel={isFollowed ? `Stop following ${ticker}` : `Follow ${ticker}`}
      accessibilityRole="button"
      accessibilityState={{ disabled: !loaded, selected: isFollowed }}
      className="min-h-12 flex-row items-center gap-1.5 px-2"
      disabled={!loaded}
      hitSlop={4}
      onPress={onToggle}
      testID="follow-button"
    >
      <Icon colorClassName="accent-app-brand-ink" name={isFollowed ? 'star' : 'star-outline'} size={20} />
      <Text className="text-label text-app-brand-ink" weight="semibold">
        {isFollowed ? 'Following' : 'Follow'}
      </Text>
    </Pressable>
  )
}
