import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { type BoardRow, rowMove } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'
import { formatChange } from '@/lib/format/change'

type MarketsUiRowMoveProps = {
  row: BoardRow
  phase: MarketPhase
}

/**
 * The move under the price. Just after the bell the move since the close has nothing in it, so the row says so and
 * gives the move of the session that ended, in grey.
 */
export function MarketsUiRowMove({ phase, row }: MarketsUiRowMoveProps) {
  if (phase !== 'just-closed') return <ChangeText percent={rowMove(row, phase)} />
  return (
    <>
      <Text className="text-label text-app-muted" weight="medium">
        Just closed
      </Text>
      {row.sessionPct === null ? null : (
        <Text className="text-caption text-app-muted">Today {formatChange(row.sessionPct)}</Text>
      )}
    </>
  )
}
