import { swapSideSchema, type AfterHoursItem, type SwapSide } from '@angler-pocket/shared'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Keyboard } from 'react-native'

import { EmptyState } from '@/components/empty-state'
import { Text } from '@/components/text'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { AfterHoursUiNoReliablePrice } from '@/features/after-hours/ui/after-hours-ui-no-reliable-price'
import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { useScrollToResult } from '@/features/shell/data-access/use-scroll-to-result'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { usePreparedQuote } from '@/features/swap/data-access/use-prepared-quote'
import { useSwapFlow } from '@/features/swap/data-access/use-swap-flow'
import { SwapUiAmountForm } from '@/features/swap/ui/swap-ui-amount-form'
import { SwapUiQuoteSummary } from '@/features/swap/ui/swap-ui-quote-summary'
import { SwapUiSent } from '@/features/swap/ui/swap-ui-sent'
import { shortfallMessage } from '@/features/swap/util/shortfall-message'
import { SwapUiWalletError } from '@/features/swap/ui/swap-ui-wallet-error'
import { classifyWalletError, walletErrorMessage } from '@/features/swap/util/wallet-error'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { formatStockSymbol } from '@/lib/stock-symbol'

type SwapParams = { id?: string; side?: string; prepared?: string }

/** Buy or sell the token of one After Hours story. The story comes from the cached feed, by id. */
export function SwapFeatureEntry() {
  const { id, prepared, side: sideParam } = useLocalSearchParams<SwapParams>()
  const side = swapSideSchema.safeParse(sideParam)
  const feed = useAfterHours()
  const item = feed.data?.items.find((candidate) => candidate.id === id)
  // The cached feed may be older than the story of the alert: the link is called invalid only by a feed that was read
  // after this screen opened.
  const [openedAt] = useState(() => Date.now())
  const feedIsFresh = feed.dataUpdatedAt >= openedAt
  const staleWithoutStory = feed.data !== undefined && item === undefined && !feedIsFresh
  const { error: feedError, isFetching, refetch } = feed
  useEffect(() => {
    if (staleWithoutStory && !isFetching && feedError === null) void refetch()
  }, [staleWithoutStory, isFetching, feedError, refetch])

  const unreliable = feed.data?.unreliable.find((story) => story.id === id)
  if (side.success && unreliable !== undefined) {
    return (
      <ShellUiPage>
        <AfterHoursUiNoReliablePrice story={unreliable} />
      </ShellUiPage>
    )
  }
  if (!side.success || (feed.data !== undefined && item === undefined && feedIsFresh)) {
    return (
      <ShellUiPage>
        <EmptyState description="This swap link is not valid." icon="alert-circle-outline" title="Cannot swap" />
      </ShellUiPage>
    )
  }
  if (item === undefined) {
    return (
      <ShellUiPage>
        <ApiUiPending error={feed.error?.error ?? null} label="Loading the swap" onRetry={() => void feed.refetch()} />
      </ShellUiPage>
    )
  }
  return <SwapWithWallet item={item} prepared={prepared === '1'} side={side.data} />
}

/** A swap is signed by the wallet, so it needs a connected wallet: a sample wallet is only an address and cannot sign. */
function SwapWithWallet({ item, prepared, side }: { item: AfterHoursItem; prepared: boolean; side: SwapSide }) {
  const connect = useConnectWallet()
  const { address, isSample } = useActiveWallet()
  if (address === null || isSample) {
    return (
      <ShellUiPage>
        <WalletFeatureConnectCard
          connect={connect}
          description="Buying or selling is signed in your wallet. Nothing is sent without your approval."
          title="Connect a wallet to swap"
        />
      </ShellUiPage>
    )
  }
  // Keyed by the wallet, so a quote for one wallet never reaches another.
  return <SwapScreen item={item} key={address} prepared={prepared} side={side} wallet={address} />
}

type SwapScreenProps = { item: AfterHoursItem; prepared: boolean; side: SwapSide; wallet: string }

function SwapScreen({ item, prepared, side, wallet }: SwapScreenProps) {
  const router = useRouter()
  const { mutedColor } = useTheme()
  const { data: health } = useApiHealth()
  const flow = useSwapFlow(item, side, wallet, prepared)
  // A swap that a notification button opened asks for its quote by itself; the user still taps to sign.
  usePreparedQuote(flow, prepared)
  // The quote token of the backend is USDC; the app names it the way every wallet does.
  const stock = formatStockSymbol(item.token.symbol, item.ticker)
  // A prompt the user cancelled is not an error: the quote stays, ready to sign again.
  const walletMessage = flow.send.error === null ? null : walletErrorMessage(classifyWalletError(flow.send.error))
  const [spendSymbol, receiveSymbol] = side === 'buy' ? ['USDC', stock] : [stock, 'USDC']
  const { onContentSizeChange, scrollRef } = useScrollToResult(flow.shownQuote)
  // The keyboard covers the result and the button under it, and the quote is all the amount field was for.
  const requestQuote = () => {
    Keyboard.dismiss()
    flow.requestQuote()
  }

  if (flow.send.isSuccess) {
    return (
      <ShellUiPage>
        <SwapUiSent onDone={() => router.back()} signature={flow.send.data} />
      </ShellUiPage>
    )
  }

  return (
    <ShellUiPage onContentSizeChange={onContentSizeChange} scrollRef={scrollRef}>
      <Text className="px-1 text-label text-app-muted">
        {side === 'buy' ? `Buy ${item.token.name}` : `Sell ${item.token.name}`} for USDC on Solana. Your wallet signs
        and sends the swap.
      </Text>
      {health?.demo === true ? (
        <Text className="px-1 text-caption text-app-faint">
          The news, the prices and the quote of this app are recorded data. No swap is sent in demo mode.
        </Text>
      ) : null}
      <SwapUiAmountForm
        amountText={flow.amountText}
        balance={side === 'sell' ? flow.balance : null}
        canQuote={flow.canQuote}
        isQuoting={flow.quote.isPending}
        onChangeAmount={flow.changeAmount}
        onMax={flow.fillMax}
        onQuote={requestQuote}
        overBalance={flow.overBalance}
        placeholderColor={mutedColor}
        side={side}
        spendSymbol={spendSymbol}
      />
      {flow.quote.error === null || flow.isRefused ? null : (
        <ApiUiError error={flow.quote.error.error} onRetry={flow.requestQuote} />
      )}
      {flow.shownQuote === null ? null : (
        <SwapUiQuoteSummary
          isDemo={flow.quote.data?.transaction === null}
          isRefused={flow.isRefused}
          isSigning={flow.send.isPending}
          onRefresh={flow.requestQuote}
          onSign={flow.sign}
          quote={flow.shownQuote}
          receiveSymbol={receiveSymbol}
          secondsLeft={flow.secondsLeft}
          shortfall={
            flow.insufficient
              ? shortfallMessage({
                  held: flow.spendBalance,
                  needed: flow.shownQuote.spendAmount,
                  side,
                  symbol: spendSymbol,
                })
              : null
          }
          spendSymbol={spendSymbol}
        />
      )}
      {walletMessage === null ? null : <SwapUiWalletError message={walletMessage} />}
    </ShellUiPage>
  )
}
