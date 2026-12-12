import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { type BoardRow, rowMove } from '@/features/markets/util/market-board'
import type { MarketPhase } from '@/features/markets/util/market-phase'
import { formatChange } from '@/lib/change'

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
        <Text className="text-caption text-app-muted" tabular>
          Today {formatChange(row.sessionPct)}
        </Text>
      )}
    </>
  )
}
