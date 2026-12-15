import type { SwapSide } from '@angler-pocket/shared'
import { Stack, useIsFocused, useRouter } from 'expo-router'
import { Keyboard } from 'react-native'

import { Text } from '@/components/ui/text'
import { NEWS_CLOCK_MS, swap } from '@/config'
import { useSinceAlert } from '@/features/alerts/data-access/use-since-alert'
import { AlertsUiSinceCard } from '@/features/alerts/ui/alerts-ui-since-card'
import { useNow } from '@/platform/shell/use-now'
import type { TradeStock } from '@/features/after-hours/util/stock-subject'
import { useApiHealth } from '@/platform/api/use-api-health'
import { useMarketOpen } from '@/features/markets/data-access/use-market-open'
import { ApiUiError } from '@/components/api/api-ui-error'
import { useScrollToResult } from '@/platform/shell/use-scroll-to-result'
import { useTheme } from '@/platform/shell/use-theme'
import { ShellUiPage } from '@/components/shell/shell-ui-page'
import { useSwapFlow } from '@/features/swap/data-access/use-swap-flow'
import { SwapUiDetails } from '@/features/swap/ui/swap-ui-details'
import { SwapUiFooter } from '@/features/swap/ui/swap-ui-footer'
import { SwapUiGetCard } from '@/features/swap/ui/swap-ui-get-card'
import { SwapUiHeader } from '@/features/swap/ui/swap-ui-header'
import { SwapUiPayCard } from '@/features/swap/ui/swap-ui-pay-card'
import { SwapUiSent } from '@/features/swap/ui/swap-ui-sent'
import { SwapUiWalletError } from '@/features/swap/ui/swap-ui-wallet-error'
import { amountChips } from '@/features/swap/util/amount/amount-chips'
import { isSwapAmount } from '@/features/swap/util/amount/amount-input'
import { describeQuotePrice } from '@/features/swap/util/quote/quote-price'
import { balanceNote, tradeButton } from '@/features/swap/util/trade-state'
import { classifyWalletError, walletErrorMessage } from '@/features/wallet/util/wallet-error'
import { formatUsd } from '@/lib/format/format'
import { amountKindOf, formatAmountWithSymbol } from '@/features/swap/util/amount/amount-text'
import { formatStockSymbol } from '@/lib/market/stock-symbol'

type SwapFeatureTradeProps = {
  asOf: string | undefined
  item: TradeStock
  prepared: boolean
  side: SwapSide
  /** The story the trade was opened from; its alert, when it has one, is shown above the amount. */
  storyId?: string
  wallet: string
}

/** Buy or sell one tokenized stock for USDC: pick an amount, read the quote, confirm in the wallet. */
export function SwapFeatureTrade({ asOf, item, prepared, side, storyId, wallet }: SwapFeatureTradeProps) {
  const router = useRouter()
  const now = useNow(NEWS_CLOCK_MS)
  // The sheet of a sent trade is a window over the whole app: it waits while another screen is open over this one.
  const focused = useIsFocused()
  const sinceAlert = useSinceAlert(storyId)
  const { mutedColor } = useTheme()
  const { data: health } = useApiHealth()
  const flow = useSwapFlow(item, side, wallet, prepared)
  const marketOpen = useMarketOpen(item.market)
  const stock = formatStockSymbol(item.token.symbol, item.ticker)
  const [spendSymbol, receiveSymbol] = side === 'buy' ? [swap.quoteSymbol, stock] : [stock, swap.quoteSymbol]
  // A prompt the user cancelled is not an error: the quote stays, ready to sign again.
  const walletMessage = flow.send.error === null ? null : walletErrorMessage(classifyWalletError(flow.send.error))
  const { onContentSizeChange, scrollRef } = useScrollToResult(flow.shownQuote)
  // The keyboard covers the result and the button under it.
  const requestQuote = () => {
    Keyboard.dismiss()
    flow.requestQuote()
  }

  const { shownQuote } = flow
  const shownPriceUsd = item.token.priceUsd
  const price =
    shownQuote === null
      ? null
      : describeQuotePrice({
          marketOpen,
          quote: shownQuote,
          shownPriceUsd,
          side,
          symbol: stock,
          warnGapPct: swap.warnPriceGapPct,
        })
  const quoteData = flow.quote.data
  // A refusal with enough in the wallet is not a shortfall: the balance line and the button must not say the wallet is short.
  const heldCoversSpend = flow.balance !== null && flow.spendAmount !== null && flow.balance >= flow.spendAmount
  const walletShort = flow.short && !heldCoversSpend
  const button = tradeButton({
    expired: !flow.isRefused && quoteData !== undefined && flow.secondsLeft === 0,
    hasQuote: shownQuote !== null,
    isQuoting: flow.isQuoting,
    quoteFailed: flow.quote.error !== null && !flow.isRefused,
    isDemo: quoteData?.transaction === null,
    isSigning: flow.send.isPending,
    needs:
      walletShort && flow.spendAmount !== null
        ? { amount: flow.spendAmount, symbol: spendSymbol, kind: amountKindOf(spendSymbol) }
        : null,
    unfilled: flow.short && heldCoversSpend,
  })
  const chips = amountChips({
    balance: flow.balance,
    buyAmounts: swap.buyChips,
    sellPercents: swap.sellChipPercents,
    side,
  }).map((chip) => ({
    id: chip.id,
    label: chip.label,
    selected: flow.amountText === chip.amount,
    onPress: () => {
      Keyboard.dismiss()
      flow.quoteAmount(chip.amount)
    },
  }))
  const worthText =
    side === 'sell' && shownPriceUsd !== null && isSwapAmount(flow.amountText)
      ? `≈ ${formatUsd(Number(flow.amountText) * shownPriceUsd)}`
      : null

  return (
    <>
      <Stack.Screen options={{ title: `${side === 'buy' ? 'Buy' : 'Sell'} ${item.company}` }} />
      <ShellUiPage
        footer={<SwapUiFooter button={button} onRefresh={requestQuote} onSign={flow.sign} />}
        onContentSizeChange={onContentSizeChange}
        scrollRef={scrollRef}
      >
        <SwapUiHeader
          asOf={asOf}
          logoUrl={item.token.logoUrl}
          marketOpen={marketOpen}
          priceUsd={shownPriceUsd}
          symbol={stock}
        />
        {health?.demo === true ? (
          <Text className="px-1 text-caption text-app-faint">
            The news, the prices and the quote of this app are recorded data. No trade is sent in demo mode.
          </Text>
        ) : null}
        {sinceAlert === null ? null : (
          <AlertsUiSinceCard
            checkedAt={sinceAlert.checkedAt}
            now={now}
            onOpenStory={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
            since={sinceAlert.since}
            ticker={item.ticker}
          />
        )}
        <SwapUiPayCard
          amountText={flow.amountText}
          chips={chips}
          chipsDisabled={!flow.chipsReady}
          note={balanceNote({ held: flow.balance, short: walletShort, side, symbol: spendSymbol })}
          onChangeAmount={flow.changeAmount}
          placeholderColor={mutedColor}
          side={side}
          symbol={spendSymbol}
          worthText={worthText}
        />
        {flow.quote.error === null || flow.isRefused ? null : (
          <ApiUiError error={flow.quote.error.error} onRetry={requestQuote} subject="The quote" />
        )}
        {shownQuote === null ? null : (
          <>
            <SwapUiGetCard
              price={price}
              quotedAtMs={flow.quote.submittedAt}
              quote={shownQuote}
              secondsLeft={flow.isRefused || quoteData === undefined ? null : flow.secondsLeft}
              symbol={receiveSymbol}
              ttlSeconds={flow.isRefused || quoteData === undefined ? null : quoteData.ttlSeconds}
            />
            <SwapUiDetails quote={shownQuote} />
          </>
        )}
        {walletMessage === null ? null : <SwapUiWalletError message={walletMessage} />}
      </ShellUiPage>
      {focused && flow.send.isSuccess && quoteData !== undefined ? (
        <SwapUiSent
          onDone={() => router.back()}
          paid={formatAmountWithSymbol(quoteData.quote.spendAmount, spendSymbol)}
          received={formatAmountWithSymbol(quoteData.quote.receiveAmount, receiveSymbol)}
          signature={flow.send.data}
        />
      ) : null}
    </>
  )
}
