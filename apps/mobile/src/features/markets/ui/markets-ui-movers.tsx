import { View } from 'react-native'

import { Text } from '@/components/text'
import { MarketsUiLastNightRow } from '@/features/markets/ui/markets-ui-last-night-row'
import { MarketsUiRow } from '@/features/markets/ui/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/market-board'
import type { MarketPhase } from '@/features/markets/util/market-phase'

type MarketsUiMoversProps = {
  phase: MarketPhase
  /** In the order of the phase (see `orderBoard`). */
  rows: readonly BoardRow[]
  /** What the order or the move is measured from, above the list; null while the exchange is open. */
  label: string | null
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
}

function ListLabel({ children }: { children: string }) {
  return (
    <Text className="px-4 pb-2 pt-1 text-label text-app-muted" weight="medium">
      {children}
    </Text>
  )
}

/** While the exchange is open the overnight stories come first, then the rest of the board by today's move. */
export function MarketsUiMovers({ label, onOpen, onToggleFollow, phase, rows }: MarketsUiMoversProps) {
  if (phase !== 'open') {
    const deep = rows.filter((row) => row.deepPool)
    const smaller = rows.filter((row) => !row.deepPool)
    const renderRow = (row: BoardRow) => (
      <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} phase={phase} row={row} />
    )
    return (
      <View>
        {label === null ? null : <ListLabel>{label}</ListLabel>}
        {deep.map(renderRow)}
        {deep.length === 0 || smaller.length === 0 ? null : (
          <View className="pt-4">
            <ListLabel>Smaller pools and price gaps</ListLabel>
          </View>
        )}
        {smaller.map(renderRow)}
      </View>
    )
  }

  const lastNight = rows.filter((row) => row.stories > 0)
  const today = rows.filter((row) => row.stories === 0)
  return (
    <View>
      {lastNight.length === 0 ? null : (
        <>
          <ListLabel>Last night on Solana</ListLabel>
          {lastNight.map((row) => (
            <MarketsUiLastNightRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
          ))}
        </>
      )}
      {today.length === 0 ? null : (
        <>
          <ListLabel>Today</ListLabel>
          {today.map((row) => (
            <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} phase={phase} row={row} />
          ))}
        </>
      )}
    </View>
  )
}
