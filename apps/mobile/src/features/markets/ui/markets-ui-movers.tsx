import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/card'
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

/**
 * One group of the board as an Angler list card: its title and its count on top, the rows under it. The rows bring their
 * own hairline; the last one lies on the border of the card.
 */
function Group({ children, count, title }: { children: ReactNode; count: number; title: string }) {
  return (
    <View className="px-4 pb-4">
      <Card>
        <CardHeader meta={String(count)} title={title} />
        <View className="-mb-px">{children}</View>
      </Card>
    </View>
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
        {deep.length === 0 ? null : (
          <Group count={deep.length} title={label ?? 'Movers'}>
            {deep.map(renderRow)}
          </Group>
        )}
        {smaller.length === 0 ? null : (
          <Group count={smaller.length} title="Smaller pools and price gaps">
            {smaller.map(renderRow)}
          </Group>
        )}
      </View>
    )
  }

  const lastNight = rows.filter((row) => row.stories > 0)
  const today = rows.filter((row) => row.stories === 0)
  return (
    <View>
      {lastNight.length === 0 ? null : (
        <Group count={lastNight.length} title="Last night on Solana">
          {lastNight.map((row) => (
            <MarketsUiLastNightRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} row={row} />
          ))}
        </Group>
      )}
      {today.length === 0 ? null : (
        <Group count={today.length} title="Today">
          {today.map((row) => (
            <MarketsUiRow key={row.ticker} onLongPress={onToggleFollow} onPress={onOpen} phase={phase} row={row} />
          ))}
        </Group>
      )}
    </View>
  )
}
