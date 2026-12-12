import type { SwapQuote } from '@angler-pocket/shared'
import { Button } from '@/components/button'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { formatPercent } from '@/lib/change'
import { formatAmount } from '@/lib/format'

const BPS_PER_PERCENT = 100

type SwapUiQuoteSummaryProps = {
  quote: SwapQuote
  spendSymbol: string
  receiveSymbol: string
  /** Whole seconds until the quote expires; 0 when it has. */
  secondsLeft: number
  /** Why the wallet cannot sign this quote (it does not hold what the quote spends); null when it can. */
  shortfall: string | null
  /** The backend refused the swap and sent the quote only: there is no transaction and nothing expires. */
  isRefused: boolean
  /** A recorded quote of the demo: it has no transaction, and nothing is sent. */
  isDemo: boolean
  isSigning: boolean
  onSign: () => void
  /** Asks for a fresh quote with the same amount. */
  onRefresh: () => void
}

function Row({ danger = false, label, value }: { danger?: boolean; label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4">
      <Text className={danger ? 'text-label text-app-danger' : 'text-label text-app-muted'}>{label}</Text>
      <Text
        className={danger ? 'flex-1 text-right text-label text-app-danger' : 'flex-1 text-right text-label'}
        weight="medium"
      >
        {value}
      </Text>
    </View>
  )
}

export function SwapUiQuoteSummary({
  isDemo,
  isRefused,
  isSigning,
  onRefresh,
  onSign,
  quote,
  receiveSymbol,
  secondsLeft,
  shortfall,
  spendSymbol,
}: SwapUiQuoteSummaryProps) {
  const expired = !isRefused && secondsLeft === 0

  return (
    <Card className="gap-3 p-4" testID="quote-summary">
      <Row label="You pay" value={`${formatAmount(quote.spendAmount)} ${spendSymbol}`} />
      <Row label="You get, about" value={`${formatAmount(quote.receiveAmount)} ${receiveSymbol}`} />
      <Row label="At least" value={`${formatAmount(quote.minReceiveAmount)} ${receiveSymbol}`} />
      <Row
        danger={quote.highPriceImpact}
        label="Price impact"
        value={quote.priceImpactPct === null ? 'Not measured in demo mode' : formatPercent(quote.priceImpactPct)}
      />
      {quote.highPriceImpact ? (
        <Text className="text-caption text-app-danger">
          High price impact: you get noticeably less than the market price. A smaller amount costs less.
        </Text>
      ) : null}
      <Row label="Slippage allowed" value={formatPercent(quote.slippageBps / BPS_PER_PERCENT)} />
      <Row label="Route" value={quote.route.length === 0 ? 'Jupiter' : quote.route.join(', ')} />
      {shortfall === null ? null : (
        <Text accessibilityRole="alert" className="text-label text-app-danger" testID="shortfall">
          {shortfall}
        </Text>
      )}
      {expired ? (
        <Button onPress={onRefresh} size="lg">
          Quote expired, get a new one
        </Button>
      ) : (
        <>
          <Button
            isDisabled={isDemo || isRefused || isSigning || shortfall !== null}
            onPress={onSign}
            size="lg"
            testID="confirm-button"
          >
            {isSigning ? 'Waiting for your wallet' : 'Confirm in wallet'}
          </Button>
          {isRefused ? null : (
            <Text className="text-center text-caption text-app-faint">
              {isDemo ? 'Demo mode: no swap is sent.' : `Valid for ${secondsLeft}s. Your wallet shows it again.`}
            </Text>
          )}
        </>
      )}
      <Text className="text-center text-caption text-app-faint">Powered by Jupiter · Swap API v2</Text>
    </Card>
  )
}
