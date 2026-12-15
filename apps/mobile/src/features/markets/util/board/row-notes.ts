import { formatChange } from '../../../../lib/format/change'
import { formatPrice, formatUsdCompact } from '../../../../lib/format/format'
import { type BoardRow, rowMove } from './market-board'
import type { MarketPhase } from '../../../after-hours/util/phase/market-phase'

const GAP_DECIMALS = 1

/** "$41.0K pool" for a pool under the deep-pool level, so the depth shows next to a move it may explain; else null. */
export function poolSizeText({ smallPoolUsd }: Pick<BoardRow, 'smallPoolUsd'>): string | null {
  return smallPoolUsd === null ? null : `${formatUsdCompact(smallPoolUsd)} pool`
}

/** "1 story" or "3 stories". */
export function formatStoryCount(count: number): string {
  return `${count} ${count === 1 ? 'story' : 'stories'}`
}

/** What the amber dot next to a move means: "Pool price 2.9% above all venues". */
export function gapNoteLabel(gapPct: number): string {
  return `Pool price ${Math.abs(gapPct).toFixed(GAP_DECIMALS)}% ${gapPct > 0 ? 'above' : 'below'} all venues`
}

/**
 * The whole row for a screen reader, the notes that the eye gets from the pool text and the amber dot included:
 * "FWDI, Forward Industries, $2.81, +6.01%, $41.0K pool, Pool price 2.9% above all venues".
 */
export function rowAccessibilityLabel(row: BoardRow, phase: MarketPhase): string {
  const move = rowMove(row, phase)
  return [
    row.ticker,
    row.company,
    row.token.priceUsd === null ? 'no price' : formatPrice(row.token.priceUsd),
    move === null ? 'no move' : formatChange(move),
    poolSizeText(row),
    row.notedGapPct === null ? null : gapNoteLabel(row.notedGapPct),
    row.stories > 0 ? `${formatStoryCount(row.stories)} since the close` : null,
  ]
    .filter((part) => part !== null)
    .join(', ')
}
