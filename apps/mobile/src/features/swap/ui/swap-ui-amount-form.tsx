import type { SwapSide } from '@angler-pocket/shared'
import { Button } from 'heroui-native/button'
import { Pressable, TextInput, View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { formatAmount } from '@/lib/format'

type SwapUiAmountFormProps = {
  side: SwapSide
  /** The symbol of the token that is spent. */
  spendSymbol: string
  amountText: string
  onChangeAmount: (text: string) => void
  canQuote: boolean
  /** What the wallet holds of the spent token, when the amount is capped by it (a sell); otherwise null. */
  balance: number | null
  overBalance: boolean
  onMax: () => void
  isQuoting: boolean
  onQuote: () => void
  /** For the color of the hint text, which a className cannot set. */
  placeholderColor: string
}

export function SwapUiAmountForm({
  amountText,
  balance,
  canQuote,
  isQuoting,
  onChangeAmount,
  onMax,
  onQuote,
  overBalance,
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
          // Done on the keyboard asks for the quote, as the button does.
          onSubmitEditing={canQuote ? onQuote : undefined}
          returnKeyType="done"
          placeholder="0.00"
          testID="swap-amount"
          placeholderTextColor={placeholderColor}
          value={amountText}
        />
        {balance === null ? null : (
          <View className="flex-row items-center justify-between">
            <Text className={overBalance ? 'text-xs text-app-danger' : 'text-xs text-app-faint'}>
              {overBalance
                ? `More than you hold: ${formatAmount(balance)} ${spendSymbol}`
                : `You hold ${formatAmount(balance)} ${spendSymbol}`}
            </Text>
            {balance > 0 ? (
              <Pressable accessibilityRole="button" hitSlop={8} onPress={onMax}>
                <Text className="text-xs text-app-muted" weight="semibold">
                  Max
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>
      <Button isDisabled={!canQuote} onPress={onQuote} size="lg" testID="get-quote-button">
        {isQuoting ? 'Getting a quote' : 'Get a quote'}
      </Button>
    </Card>
  )
}
