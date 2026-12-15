import type { SwapQuote } from '@angler-pocket/shared'
import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { Card } from '@/components/ui/data/card'
import { DetailBox, DetailRow } from '@/components/ui/data/detail-row'
import { formatPercent } from '@/lib/format/change'

type SwapUiDetailsProps = {
  quote: SwapQuote
}

/** The figures that the wallet shows again before it signs, closed until asked for, and the attribution the router asks for. */
export function SwapUiDetails({ quote }: SwapUiDetailsProps) {
  const [open, setOpen] = useState(false)

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="min-h-12 flex-row items-center justify-between px-4 active:bg-app-selected"
        onPress={() => setOpen((value) => !value)}
        testID="details-toggle"
      >
        <Text className="text-body" weight="semibold">
          Details
        </Text>
        <Icon colorClassName="accent-app-muted" name={open ? 'chevron-up' : 'chevron-down'} size={18} />
      </Pressable>
      {open ? (
        <View className="px-4 pb-3">
          <DetailBox>
            <DetailRow
              label="Route price impact"
              tone={quote.priceImpactPct === null ? 'muted' : 'ink'}
              value={
                quote.priceImpactPct === null
                  ? 'Not measured in demo mode'
                  : `${formatPercent(quote.priceImpactPct)} (Jupiter)`
              }
            />
            <DetailRow label="Route" value={quote.route.length === 0 ? 'Jupiter' : quote.route.join(', ')} />
          </DetailBox>
        </View>
      ) : null}
      <Text className="border-t border-app-hairline px-4 py-3 text-center text-caption text-app-faint">
        Powered by Jupiter · Swap API v2
      </Text>
    </Card>
  )
}
