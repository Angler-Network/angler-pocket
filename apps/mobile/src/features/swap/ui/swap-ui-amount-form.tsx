import type { SwapSide } from '@angler-pocket/shared'
import { Button } from 'heroui-native/button'
import { TextInput, View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'

type SwapUiAmountFormProps = {
  side: SwapSide
  /** The symbol of the token that is spent. */
  spendSymbol: string
  amountText: string
  onChangeAmount: (text: string) => void
  canQuote: boolean
  isQuoting: boolean
  onQuote: () => void
  /** For the color of the hint text, which a className cannot set. */
  placeholderColor: string
}

export function SwapUiAmountForm({
  amountText,
  canQuote,
  isQuoting,
  onChangeAmount,
  onQuote,
  placeholderColor,
  side,
  spendSymbol,
}: SwapUiAmountFormProps) {
  return (
    <Card className="gap-4 p-4">
      <View className="gap-2">
        <Text className="text-sm text-app-muted" weight="medium">
          {side === 'buy' ? `You pay, in ${spendSymbol}` : `You sell, in ${spendSymbol}`}
        </Text>
        <TextInput
          accessibilityLabel={`Amount in ${spendSymbol}`}
          className="rounded-control border border-app-field-border bg-app-field px-4 py-3 font-sora-medium text-metric-lg text-app-ink"
          inputMode="decimal"
          onChangeText={onChangeAmount}
          onSubmitEditing={canQuote ? onQuote : undefined}
          placeholder="0.00"
          placeholderTextColor={placeholderColor}
          value={amountText}
        />
      </View>
      <Button isDisabled={!canQuote} onPress={onQuote} size="lg">
        {isQuoting ? 'Getting a quote' : 'Get a quote'}
      </Button>
    </Card>
  )
}
