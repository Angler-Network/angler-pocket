import { swapSideSchema, type AfterHoursItem, type SwapSide } from '@angler-pocket/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'

import { EmptyState } from '@/components/empty-state'
import { LoadingState } from '@/components/loading-state'
import { Text } from '@/components/text'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useSwapFlow } from '@/features/swap/data-access/use-swap-flow'
import { SwapUiAmountForm } from '@/features/swap/ui/swap-ui-amount-form'
import { SwapUiQuoteSummary } from '@/features/swap/ui/swap-ui-quote-summary'
import { SwapUiSent } from '@/features/swap/ui/swap-ui-sent'
import { SwapUiWalletError } from '@/features/swap/ui/swap-ui-wallet-error'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { formatError } from '@/features/wallet/util/format-error'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

type SwapParams = { id?: string; side?: string }

/** Buy or sell the token of one After Hours story. The story comes from the cached feed, by id. */
export function SwapFeatureEntry() {
  const { id, side: sideParam } = useLocalSearchParams<SwapParams>()
  const side = swapSideSchema.safeParse(sideParam)
  const feed = useAfterHours()
  const item = feed.data?.items.find((candidate) => candidate.id === id)

  if (!side.success || (feed.data !== undefined && item === undefined)) {
    return (
      <ShellUiPage>
        <EmptyState description="This swap link is not valid." icon="alert-circle-outline" title="Cannot swap" />
      </ShellUiPage>
    )
  }
  if (item === undefined) {
    return (
      <ShellUiPage>
        {feed.error === null ? (
          <LoadingState label="Loading" />
        ) : (
          <ApiUiError error={feed.error.error} onRetry={() => void feed.refetch()} />
        )}
      </ShellUiPage>
    )
  }
  return (
    <ShellUiPage>
      <WalletFeatureGate>
        <SwapWithWallet item={item} side={side.data} />
      </WalletFeatureGate>
    </ShellUiPage>
  )
}

function SwapWithWallet({ item, side }: { item: AfterHoursItem; side: SwapSide }) {
  const { address } = useActiveWallet()
  // The gate shows the connect card until there is an address.
  return address === null ? null : <SwapScreen item={item} side={side} wallet={address} />
}

type SwapScreenProps = { item: AfterHoursItem; side: SwapSide; wallet: string }

function SwapScreen({ item, side, wallet }: SwapScreenProps) {
  const router = useRouter()
  const { mutedColor } = useTheme()
  const { data: health } = useApiHealth()
  const flow = useSwapFlow(item, side, wallet)
  // The quote token of the backend is USDC; the app names it the way every wallet does.
  const stock = item.token.symbol
  const [spendSymbol, receiveSymbol] = side === 'buy' ? ['USDC', stock] : [stock, 'USDC']

  if (flow.send.isSuccess) return <SwapUiSent onDone={() => router.back()} signature={flow.send.data} />

  return (
    <>
      <Text className="px-1 text-sm text-app-muted">
        {side === 'buy' ? `Buy ${item.token.name}` : `Sell ${item.token.name}`} for USDC on Solana. Your wallet signs
        and sends the swap.
      </Text>
      {health?.demo === true ? (
        <Text className="px-1 text-xs text-app-faint">
          The news and prices of this app are recorded data. The quote here is live, from Jupiter.
        </Text>
      ) : null}
      <SwapUiAmountForm
        amountText={flow.amountText}
        balance={side === 'sell' ? flow.balance : null}
        canQuote={flow.canQuote}
        isQuoting={flow.quote.isPending}
        onChangeAmount={flow.changeAmount}
        onMax={flow.fillMax}
        onQuote={flow.requestQuote}
        overBalance={flow.overBalance}
        placeholderColor={mutedColor}
        side={side}
        spendSymbol={spendSymbol}
      />
      {flow.quote.error === null ? null : <ApiUiError error={flow.quote.error.error} onRetry={flow.requestQuote} />}
      {flow.quote.data === undefined ? null : (
        <SwapUiQuoteSummary
          isSigning={flow.send.isPending}
          onRefresh={flow.requestQuote}
          onSign={flow.sign}
          quote={flow.quote.data.quote}
          receiveSymbol={receiveSymbol}
          secondsLeft={flow.secondsLeft}
          spendSymbol={spendSymbol}
        />
      )}
      {flow.send.error === null ? null : <SwapUiWalletError message={formatError(flow.send.error)} />}
    </>
  )
}
