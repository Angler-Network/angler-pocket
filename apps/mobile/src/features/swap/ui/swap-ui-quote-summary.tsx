import type { SwapQuote } from '@angler-pocket/shared'
import { Button } from 'heroui-native/button'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { formatAmount } from '@/lib/format'

type SwapUiQuoteSummaryProps = {
  quote: SwapQuote
  spendSymbol: string
  receiveSymbol: string
  /** Whole seconds until the quote expires; 0 when it has. */
  secondsLeft: number
  isSigning: boolean
  onSign: () => void
  /** Asks for a fresh quote with the same amount. */
  onRefresh: () => void
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4">
      <Text className="text-sm text-app-muted">{label}</Text>
      <Text className="flex-1 text-right text-sm" weight="medium">
        {value}
      </Text>
    </View>
  )
}

export function SwapUiQuoteSummary({
  isSigning,
  onRefresh,
  onSign,
  quote,
  receiveSymbol,
  secondsLeft,
  spendSymbol,
}: SwapUiQuoteSummaryProps) {
  const expired = secondsLeft === 0

  return (
    <Card className="gap-3 p-4">
      <Row label="You pay" value={`${formatAmount(quote.spendAmount)} ${spendSymbol}`} />
      <Row label="You get, about" value={`${formatAmount(quote.receiveAmount)} ${receiveSymbol}`} />
      <Row label="At least" value={`${formatAmount(quote.minReceiveAmount)} ${receiveSymbol}`} />
      <Row label="Price impact" value={`${quote.priceImpactPct.toFixed(2)}%`} />
      <Row label="Slippage allowed" value={`${(quote.slippageBps / 100).toFixed(2)}%`} />
      <Row label="Route" value={quote.route.length === 0 ? 'Jupiter' : quote.route.join(', ')} />
      {expired ? (
        <Button onPress={onRefresh} size="lg">
          Quote expired, get a new one
        </Button>
      ) : (
        <>
          <Button isDisabled={isSigning} onPress={onSign} size="lg">
            {isSigning ? 'Waiting for your wallet' : 'Confirm in wallet'}
          </Button>
          <Text className="text-center text-xs text-app-faint">
            Valid for {secondsLeft}s. Your wallet shows it again.
          </Text>
        </>
      )}
    </Card>
  )
}
