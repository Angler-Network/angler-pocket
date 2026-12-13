import type { SwapQuote } from '@angler-pocket/shared'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { Card } from '@/components/card'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { formatPercent } from '@/lib/change'
import { formatAmountWithSymbol } from '@/lib/amount-text'

const BPS_PER_PERCENT = 100

type SwapUiDetailsProps = {
  quote: SwapQuote
  receiveSymbol: string
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4">
      <Text className="text-label text-app-muted">{label}</Text>
      <Text className="flex-1 text-right text-label" weight="medium">
        {value}
      </Text>
    </View>
  )
}

/** The figures that the wallet shows again before it signs, closed until asked for, and the attribution the router asks for. */
export function SwapUiDetails({ quote, receiveSymbol }: SwapUiDetailsProps) {
  const [open, setOpen] = useState(false)

  return (
    <Card className="gap-3 p-4">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="min-h-12 flex-row items-center justify-between"
        onPress={() => setOpen((value) => !value)}
        testID="details-toggle"
      >
        <Text className="text-label" weight="semibold">
          Details
        </Text>
        <Icon colorClassName="accent-app-muted" name={open ? 'chevron-up' : 'chevron-down'} size={18} />
      </Pressable>
      {open ? (
        <View className="gap-3">
          <Row label="At least" value={formatAmountWithSymbol(quote.minReceiveAmount, receiveSymbol)} />
          <Row
            label="Route price impact"
            value={
              quote.priceImpactPct === null
                ? 'Not measured in demo mode'
                : `${formatPercent(quote.priceImpactPct)} (Jupiter)`
            }
          />
          <Row label="Slippage allowed" value={formatPercent(quote.slippageBps / BPS_PER_PERCENT)} />
          <Row label="Route" value={quote.route.length === 0 ? 'Jupiter' : quote.route.join(', ')} />
        </View>
      ) : null}
      <Text className="text-center text-caption text-app-faint">Powered by Jupiter · Swap API v2</Text>
    </Card>
  )
}
