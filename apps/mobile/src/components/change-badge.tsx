import { cn } from 'heroui-native/utils'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { type ChangeDirection, formatChange, getChangeDirection } from '@/lib/change'

const toneClass: Record<ChangeDirection, { box: string; text: string }> = {
  up: { box: 'bg-app-up/15', text: 'text-app-up' },
  down: { box: 'bg-app-down/15', text: 'text-app-down' },
  flat: { box: 'bg-app-chip', text: 'text-app-muted' },
}

type ChangeBadgeProps = {
  /** Price change in percent, for example 3.4 for +3.4%. */
  percent: number
}

export function ChangeBadge({ percent }: ChangeBadgeProps) {
  const tone = toneClass[getChangeDirection(percent)]

  return (
    <View className={cn('self-start rounded-control px-2 py-1', tone.box)}>
      <Text className={cn('text-xs', tone.text)} weight="semibold">
        {formatChange(percent)}
      </Text>
    </View>
  )
}
