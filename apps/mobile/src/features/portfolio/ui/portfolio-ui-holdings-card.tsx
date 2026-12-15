import type { Holding } from '@angler-pocket/shared'
import { useState } from 'react'
import { Pressable } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { TableHeader } from '@/components/ui/data/table'
import { PORTFOLIO_VISIBLE_ROWS } from '@/config'
import { HOLDING_COLUMNS, PortfolioUiHoldingRow } from '@/features/portfolio/ui/portfolio-ui-holding-row'

type HoldingLine = { holding: Holding; movePct: number | null }

type PortfolioUiHoldingsCardProps = {
  title: string
  /** The header of the move column: "24h", or "Since close" for the stocks. */
  moveLabel: string
  lines: readonly HoldingLine[]
}

/**
 * One group of the wallet as the wallet table of Angler Trade: the title and the count, a table header, the rows, and a
 * "Show all" row with a hairline above it when there are more rows than fit.
 */
export function PortfolioUiHoldingsCard({ lines, moveLabel, title }: PortfolioUiHoldingsCardProps) {
  const [all, setAll] = useState(false)
  const folded = lines.length - PORTFOLIO_VISIBLE_ROWS
  const shown = all || folded <= 0 ? lines : lines.slice(0, PORTFOLIO_VISIBLE_ROWS)
  const columns = [
    { label: 'Token', className: 'min-w-0 flex-1' },
    { label: 'Value', align: 'right', className: HOLDING_COLUMNS.value },
    { label: moveLabel, align: 'right', className: HOLDING_COLUMNS.move },
  ] as const

  return (
    <Card>
      <CardHeader meta={String(lines.length)} title={title} />
      <TableHeader columns={columns} />
      {shown.map(({ holding, movePct }, index) => (
        <PortfolioUiHoldingRow
          holding={holding}
          key={holding.mint}
          last={index === shown.length - 1}
          movePct={movePct}
        />
      ))}
      {folded > 0 ? (
        <Pressable
          accessibilityRole="button"
          className="min-h-11 items-center justify-center border-t border-app-hairline active:bg-app-selected"
          onPress={() => setAll(!all)}
        >
          <Text className="text-caption text-app-muted" weight="semibold">
            {all ? 'Show fewer' : `Show all ${lines.length}`}
          </Text>
        </Pressable>
      ) : null}
    </Card>
  )
}
