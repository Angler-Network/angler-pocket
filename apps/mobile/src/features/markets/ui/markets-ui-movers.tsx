import { View } from 'react-native'

import { Text } from '@/components/text'
import { MarketsUiRow } from '@/features/markets/ui/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/market-board'

type MarketsUiMoversProps = {
  rows: readonly BoardRow[]
  /** "Since Fri close": what the moves measure; null when the feed names no close. */
  sinceLabel: string | null
  onOpen: (leadId: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiMovers({ onOpen, onToggleFollow, rows, sinceLabel }: MarketsUiMoversProps) {
  return (
    <View>
      {sinceLabel === null ? null : (
        <Text className="px-4 pb-2 text-label text-app-muted" weight="medium">
          {sinceLabel}
        </Text>
      )}
      {rows.map((row) => (
        <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
      ))}
    </View>
  )
}
