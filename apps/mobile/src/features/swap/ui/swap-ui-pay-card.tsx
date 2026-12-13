import type { SwapSide } from '@angler-pocket/shared'
import { TextInput, View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import { type AmountChip, SwapUiAmountChips } from '@/features/swap/ui/swap-ui-amount-chips'

type SwapUiPayCardProps = {
  side: SwapSide
  /** The symbol of the token that is spent. */
  symbol: string
  amountText: string
  onChangeAmount: (text: string) => void
  /** What the amount is worth in dollars, for a sell, which is typed in shares; null when there is nothing to show. */
  worthText: string | null
  /** The balance line, or null while it is not known. */
  note: string | null
  chips: AmountChip[]
  chipsDisabled: boolean
  canQuote: boolean
  isQuoting: boolean
  onQuote: () => void
  /** For the color of the hint text, which a className cannot set. */
  placeholderColor: string
}

export function SwapUiPayCard({
  amountText,
  canQuote,
  chips,
  chipsDisabled,
  isQuoting,
  note,
  onChangeAmount,
  onQuote,
  placeholderColor,
  side,
  symbol,
  worthText,
}: SwapUiPayCardProps) {
  return (
    <Card className="gap-3 p-4">
      <Text className="text-label text-app-muted" weight="medium">
        {side === 'buy' ? 'You pay' : 'You sell'}
      </Text>
      <View className="flex-row items-center gap-2 rounded-control border border-app-field-border bg-app-field px-4">
        {side === 'buy' ? (
          <Text className="text-display text-app-muted" weight="medium">
            $
          </Text>
        ) : null}
        <TextInput
          accessibilityLabel={`Amount in ${symbol}`}
          className="min-w-0 flex-1 py-3 font-sora-medium text-display text-app-ink"
          inputMode="decimal"
          onChangeText={onChangeAmount}
          // Done on the keyboard asks for the quote, as the button does.
          onSubmitEditing={canQuote ? onQuote : undefined}
          placeholder="0"
          placeholderTextColor={placeholderColor}
          returnKeyType="done"
          style={{ fontVariant: ['tabular-nums'] }}
          testID="swap-amount"
          value={amountText}
        />
        <Text className="text-row text-app-muted" weight="semibold">
          {symbol}
        </Text>
      </View>
      {worthText === null ? null : <Text className="px-1 text-label text-app-muted">{worthText}</Text>}
      {note === null ? null : (
        <Text className="px-1 text-label text-app-muted" testID="balance-note">
          {note}
        </Text>
      )}
      {chips.length === 0 ? null : <SwapUiAmountChips chips={chips} disabled={chipsDisabled} />}
      <Button isDisabled={!canQuote} onPress={onQuote} size="lg" testID="get-quote-button" variant="outline">
        {isQuoting ? 'Getting a quote' : 'Get quote'}
      </Button>
    </Card>
  )
}
