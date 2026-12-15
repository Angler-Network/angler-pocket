import { Pressable, View } from 'react-native'

import { Text } from '@/components/ui/text'

type SectionHeaderProps = {
  actionLabel?: string
  onActionPress?: () => void
  title: string
}

export function SectionHeader({ actionLabel, onActionPress, title }: SectionHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-1">
      <Text className="text-label text-app-muted" weight="semibold">
        {title}
      </Text>
      {actionLabel && onActionPress ? (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onActionPress}>
          <Text className="text-label text-app-muted" weight="medium">
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
