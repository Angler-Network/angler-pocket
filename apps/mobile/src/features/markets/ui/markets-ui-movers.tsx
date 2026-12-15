import { View } from 'react-native'

import { ListCard } from '@/components/ui/data/list-card'
import { MarketsUiLastNightRow } from '@/features/markets/ui/row/markets-ui-last-night-row'
import { MarketsUiRow } from '@/features/markets/ui/row/markets-ui-row'
import type { BoardRow } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type MarketsUiMoversProps = {
  phase: MarketPhase
  /** In the order of the phase (see `orderBoard`). */
  rows: readonly BoardRow[]
  /** What the order or the move is measured from, above the list; null while the exchange is open. */
  label: string | null
  onOpen: (ticker: string) => void
  onToggleFollow: (ticker: string) => void
}

const MOVER_COLUMNS = [
  { label: 'Stock', className: 'flex-1' },
  { label: 'Price and move', align: 'right' },
] as const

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
        {deep.length === 0 ? null : (
          <ListCard columns={MOVER_COLUMNS} count={deep.length} title={label ?? 'Movers'}>
            {deep.map(renderRow)}
          </ListCard>
        )}
        {smaller.length === 0 ? null : (
          <ListCard columns={MOVER_COLUMNS} count={smaller.length} title="Smaller pools and price gaps">
            {smaller.map(renderRow)}
          </ListCard>
        )}
      </View>
    )
  }

  const lastNight = rows.filter((row) => row.stories > 0)
  const today = rows.filter((row) => row.stories === 0)
  return (
    <View>
      {lastNight.length === 0 ? null : (
        <ListCard columns={MOVER_COLUMNS} count={lastNight.length} title="Last night on Solana">
          {lastNight.map((row) => (
            <MarketsUiLastNightRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
          ))}
        </ListCard>
      )}
      {today.length === 0 ? null : (
        <ListCard columns={MOVER_COLUMNS} count={today.length} title="Today">
          {today.map((row) => (
            <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} phase={phase} row={row} />
          ))}
        </ListCard>
      )}
    </View>
  )
}
