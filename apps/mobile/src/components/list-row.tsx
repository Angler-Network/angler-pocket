import { cn } from 'heroui-native/utils'
import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'

type ListRowProps = {
  /** Leading visual, for example a token icon. */
  leading?: ReactNode
  onPress?: () => void
  subtitle?: string
  title: string
  /** Trailing content, for example a value and a ChangeBadge. */
  trailing?: ReactNode
}

export function ListRow({ leading, onPress, subtitle, title, trailing }: ListRowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      className={cn('min-h-16 flex-row items-center gap-3 px-4 py-3', onPress && 'active:bg-app-chip')}
      disabled={!onPress}
      onPress={onPress}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} weight="medium">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-sm text-app-muted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress && !trailing ? <Icon colorClassName="accent-app-muted" name="chevron-forward" size={18} /> : null}
    </Pressable>
  )
}
