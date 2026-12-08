import type { AfterHoursItem } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import { AfterHoursUiItem } from '@/features/after-hours/ui/after-hours-ui-item'

type AfterHoursUiListProps = {
  items: readonly AfterHoursItem[]
  followed: readonly string[]
  /** Epoch ms for the ages. */
  now: number
  onSelect: (id: string) => void
}

export function AfterHoursUiList({ followed, items, now, onSelect }: AfterHoursUiListProps) {
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          description="No news about a listed stock has a token on Solana right now. Check again later."
          icon="moon-outline"
          title="Nothing after hours"
        />
      </Card>
    )
  }

  return (
    <View className="gap-3">
      {items.map((item) => (
        <AfterHoursUiItem
          isFollowed={followed.includes(item.ticker)}
          item={item}
          key={item.id}
          now={now}
          onPress={onSelect}
        />
      ))}
    </View>
  )
}
