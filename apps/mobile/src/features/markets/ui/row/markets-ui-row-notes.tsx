import { Text } from '@/components/ui/text'
import type { BoardRow } from '@/features/markets/util/board/market-board'
import { formatStoryCount, poolSizeText } from '@/features/markets/util/board/row-notes'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'

type MarketsUiRowNotesProps = {
  row: Pick<BoardRow, 'smallPoolUsd' | 'stories'>
}

/** "2 stories · $41.0K pool" under the company of a board row, cut at its end when the row is narrow; nothing when there is no note. */
export function MarketsUiRowNotes({ row }: MarketsUiRowNotesProps) {
  const poolSize = poolSizeText(row)
  const stories = row.stories > 0 ? formatStoryCount(row.stories) : null
  if (poolSize === null && stories === null) return null
  return (
    <Text
      className="text-caption text-app-muted"
      numberOfLines={1}
      style={TITLE_MEASURE_SLACK}
      testID="board-row-notes"
      weight="medium"
    >
      {stories === null ? null : (
        <Text className="text-caption text-app-brand-ink" weight="medium">
          {stories}
        </Text>
      )}
      {stories !== null && poolSize !== null ? ' · ' : null}
      {poolSize}
    </Text>
  )
}
