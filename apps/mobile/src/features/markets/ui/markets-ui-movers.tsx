import { View } from 'react-native'

import { MarketsUiRow } from '@/features/markets/ui/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/market-board'

type MarketsUiMoversProps = {
  rows: readonly BoardRow[]
  onOpen: (leadId: string) => void
  onToggleFollow: (ticker: string) => void
}

export function MarketsUiMovers({ onOpen, onToggleFollow, rows }: MarketsUiMoversProps) {
  return (
    <View>
      {rows.map((row) => (
        <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
      ))}
    </View>
  )
}
