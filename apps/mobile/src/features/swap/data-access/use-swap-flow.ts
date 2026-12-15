import type { SwapSide } from '@angler-pocket/shared'
import { useEffect, useState } from 'react'

import { SWAP_CLOCK_MS, swap } from '@/config'
import type { TradeStock } from '@/features/after-hours/util/stock-subject'
import { useMonotonicNow } from '@/platform/shell/use-monotonic-now'
import { useHoldingBalance } from '@/features/swap/data-access/use-holding-balance'
import { useSendSwap } from '@/features/swap/data-access/use-send-swap'
import { useSwapQuote } from '@/features/swap/data-access/use-swap-quote'
import { autoQuoteAmount } from '@/features/swap/util/quote/auto-quote'
import { cleanAmountInput, isSwapAmount } from '@/features/swap/util/amount/amount-input'
import { quoteSecondsLeft } from '@/features/swap/util/quote/quote-clock'
import { presetAmountText } from '@/features/swap/util/amount/preset-amount'
import { exceedsBalance } from '@/features/swap/util/amount/sell-limit'
import { useDebouncedValue } from '@/lib/use-debounced-value'

/**
 * The steps of one trade: type or pick an amount, read the quote, sign it in the wallet. The quote is asked for by itself
 * once the typed amount stops changing; a chip asks at once. `wallet` is the address that signs; the screen is keyed by
 * it, so another wallet starts a new flow and an old quote never reaches it. `prepared` is a trade that comes from a
 * notification button: its amount is set until the user types another, and its quote comes the same way. The wallet is
 * never opened from here without a tap on the confirm button.
 */
export function useSwapFlow(item: TradeStock, side: SwapSide, wallet: string, prepared = false) {
  // What the wallet holds of what it spends: the stock of a sell, the quote token of a buy. A sell cannot be more than the
  // wallet holds, and the Max chip needs the balance before there is a quote.
  const held = useHoldingBalance(wallet, side === 'sell' ? item.token.mint : swap.quoteMint)
  // A buy does not wait for the balance: it only shows the balance, and a sell needs it for its limit.
  const limitLoading = side === 'sell' && held.loading
  const [typed, setTyped] = useState<string | null>(null)
  // The preset is taken once, when the balance is known: a later refresh of the balance must not change the amount of a
  // quote that is already on screen.
  const [preset, setPreset] = useState<string | null>(null)
  if (prepared && preset === null && !limitLoading) {
    setPreset(presetAmountText(side, held.balance, swap.quickBuyAmount))
  }
  const amountText = typed ?? preset ?? ''
  const [, recheck] = useState(0)
  const quote = useSwapQuote()
  const send = useSendSwap()
  const now = useMonotonicNow(SWAP_CLOCK_MS)

  // The backend refuses a trade the wallet cannot pay for, and still sends the quote it was given: the screen shows it.
  const refused = quote.error?.error.kind === 'insufficient_funds' ? (quote.error.error.quote ?? null) : null
  const shownQuote = quote.data?.quote ?? refused
  // Whatever the quote costs must be in the wallet: this covers the USDC of a buy as well as the stock of a sell.
  const spendAmount = shownQuote?.spendAmount ?? (isSwapAmount(amountText) ? Number(amountText) : null)
  const short = refused !== null || (spendAmount !== null && exceedsBalance(String(spendAmount), held.balance))

  const overBalance = side === 'sell' && exceedsBalance(amountText, held.balance)
  const canQuote = isSwapAmount(amountText) && !overBalance && !limitLoading && !quote.isPending
  const settledText = useDebouncedValue(amountText, swap.quoteDebounceMs)
  // A new amount resets the quote, so this is the amount of the quote on screen, on its way or refused.
  const askedFor = quote.variables?.amount
  const secondsLeft = quote.data === undefined ? 0 : quoteSecondsLeft(quote.data.ttlSeconds, quote.data.arrivedAt, now)

  const ask = (amount: string) => {
    send.reset()
    quote.mutate({ taker: wallet, mint: item.token.mint, side, amount })
  }

  const clear = () => {
    quote.reset()
    send.reset()
  }

  useEffect(() => {
    const amount = autoQuoteAmount({ amountText, askedFor, canQuote, settledText })
    if (amount !== null) ask(amount)
  })

  // A chip sets the amount and asks for the quote in the same tap, so the amount is passed on: the state has not changed yet.
  const quoteAmount = (amount: string) => {
    setTyped(amount)
    ask(amount)
  }

  return {
    amountText,
    balance: held.balance,
    // A new amount makes the old quote and its transaction wrong, so they go.
    changeAmount: (text: string) => {
      clear()
      setTyped(cleanAmountInput(text))
    },
    // The chips ask for the quote at once: not while the balance of a sell is unknown, nor while a quote is on its way.
    chipsReady: !limitLoading && !quote.isPending,
    isRefused: refused !== null,
    // A quote is on its way, or will be once the amount settles.
    isQuoting: quote.isPending || (canQuote && amountText !== askedFor),
    overBalance,
    quote,
    quoteAmount,
    requestQuote: () => ask(amountText),
    secondsLeft,
    send,
    shownQuote,
    short,
    spendAmount,
    // The clock is read again here, not only at the last render: a quote that ran out a moment ago is not signed.
    sign: () => {
      if (quote.data === undefined || quote.data.transaction === null || short || held.loading) return
      if (quoteSecondsLeft(quote.data.ttlSeconds, quote.data.arrivedAt, performance.now()) === 0) {
        recheck((count) => count + 1)
        return
      }
      send.mutate(quote.data)
    },
  }
}
