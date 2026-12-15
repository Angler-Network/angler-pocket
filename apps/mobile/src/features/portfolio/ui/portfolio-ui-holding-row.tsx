import type { Holding } from '@angler-pocket/shared'
import { useRouter } from 'expo-router'
import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { TableRow } from '@/components/ui/data/table'
import { amountKindOf } from '@/features/swap/util/amount/amount-text'
import { formatAmount, formatUsd, UNPRICED } from '@/lib/format/format'

/** The value and move columns, the same width in the header and the rows. */
export const HOLDING_COLUMNS = { value: 'w-24 text-right', move: 'w-20 text-right' } as const

type PortfolioUiHoldingRowProps = {
  holding: Holding
  /** The move in the last column: the 24 h change, or for a tokenized stock its move since the last close. */
  movePct: number | null
  last: boolean
}

/**
 * A row of the wallet table of Angler Trade: a small round logo, the symbol in semibold with the name faint after it and
 * the amount under them, then the value and the move on the right, 12 px and tabular. A tap opens the token.
 */
export function PortfolioUiHoldingRow({ holding, last, movePct }: PortfolioUiHoldingRowProps) {
  const router = useRouter()

  return (
    <Pressable
      accessibilityRole="button"
      className="active:bg-app-selected"
      onPress={() => router.push({ pathname: '/token/[mint]', params: { mint: holding.mint } })}
    >
      <TableRow last={last}>
        <TokenLogo logoUrl={holding.logoUrl} size="xs" symbol={holding.symbol} />
        <View className="min-w-0 flex-1">
          <View className="flex-row items-baseline gap-1.5">
            <Text className="text-caption" weight="semibold">
              {holding.symbol}
            </Text>
            <Text className="min-w-0 shrink text-caption text-app-faint" numberOfLines={1}>
              {holding.name}
            </Text>
          </View>
          <Text className="text-caption text-app-faint" numberOfLines={1}>
            {formatAmount(holding.amount, amountKindOf(holding.symbol))}
          </Text>
        </View>
        <Text className={`${HOLDING_COLUMNS.value} text-caption`} numberOfLines={1} weight="medium">
          {holding.valueUsd === null ? UNPRICED : formatUsd(holding.valueUsd)}
        </Text>
        <View className={`${HOLDING_COLUMNS.move} items-end`}>
          <ChangeText className="text-caption" percent={movePct} />
        </View>
      </TableRow>
    </Pressable>
  )
}
