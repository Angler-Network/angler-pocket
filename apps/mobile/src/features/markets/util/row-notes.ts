import { formatUsdCompact } from '../../../lib/format'
import type { BoardRow } from './market-board'

const GAP_DECIMALS = 1

/** "$41.0K pool" for a row under "Smaller pools", so the depth shows next to a move it may explain; null for a deep pool. */
export function poolSizeText(
  row: Pick<BoardRow, 'deepPool'> & { token: { liquidityUsd: number | null } },
): string | null {
  if (row.deepPool || row.token.liquidityUsd === null) return null
  return `${formatUsdCompact(row.token.liquidityUsd)} pool`
}

/** What the amber dot next to a move means, for a screen reader: "Pool price 2.9% above all venues". */
export function gapNoteLabel(gapPct: number): string {
  return `Pool price ${Math.abs(gapPct).toFixed(GAP_DECIMALS)}% ${gapPct > 0 ? 'above' : 'below'} all venues`
}
