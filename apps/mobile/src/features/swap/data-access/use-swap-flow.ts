import type { AfterHoursItem, SwapSide } from '@angler-pocket/shared'
import { useState } from 'react'

import { SWAP_CLOCK_MS, swap } from '@/config'
import { useMonotonicNow } from '@/features/shell/data-access/use-monotonic-now'
import { useHoldingBalance } from '@/features/swap/data-access/use-holding-balance'
import { useSendSwap } from '@/features/swap/data-access/use-send-swap'
import { useSwapQuote } from '@/features/swap/data-access/use-swap-quote'
import { cleanAmountInput, isSwapAmount } from '@/features/swap/util/amount-input'
import { quoteSecondsLeft } from '@/features/swap/util/quote-clock'
import { presetAmountText } from '@/features/swap/util/preset-amount'
import { exceedsBalance, maxAmountText } from '@/features/swap/util/sell-limit'

/**
 * The steps of one swap: type an amount, get a quote, sign it in the wallet. `wallet` is the address that signs; the
 * screen is keyed by it, so another wallet starts a new flow and an old quote never reaches it. `prepared` is a swap that
 * comes from a notification button: its amount is set until the user types another.
 */
export function useSwapFlow(item: AfterHoursItem, side: SwapSide, wallet: string, prepared = false) {
  // A sell cannot be more than the wallet holds, and the Max button needs the balance before there is a quote.
  const sellLimit = useHoldingBalance(wallet, side === 'sell' ? item.token.mint : null)
  const [typed, setTyped] = useState<string | null>(null)
  // The preset is taken once, when the balance is known: a later refresh of the balance must not change the amount of a
  // quote that is already on screen.
  const [preset, setPreset] = useState<string | null>(null)
  if (prepared && preset === null && !sellLimit.loading) {
    setPreset(presetAmountText(side, sellLimit.balance, swap.quickBuyAmount))
  }
  const amountText = typed ?? preset ?? ''
  const [, recheck] = useState(0)
  const quote = useSwapQuote()
  const send = useSendSwap()
  const now = useMonotonicNow(SWAP_CLOCK_MS)

  // The backend refuses a swap the wallet cannot pay for, and still sends the quote it was given: the screen shows it.
  const refused = quote.error?.error.kind === 'insufficient_funds' ? (quote.error.error.quote ?? null) : null
  const shownQuote = quote.data?.quote ?? refused
  // Whatever the quote costs must be in the wallet: this covers the USDC of a buy as well as the stock of a sell.
  const spend = useHoldingBalance(wallet, shownQuote?.spendMint ?? null)
  const insufficient =
    refused !== null || (shownQuote !== null && exceedsBalance(String(shownQuote.spendAmount), spend.balance))

  const overBalance = exceedsBalance(amountText, sellLimit.balance)
  const secondsLeft = quote.data === undefined ? 0 : quoteSecondsLeft(quote.data.ttlSeconds, quote.data.arrivedAt, now)

  const requestQuote = () => {
    send.reset()
    quote.mutate({ taker: wallet, mint: item.token.mint, side, amount: amountText })
  }

  const clear = () => {
    quote.reset()
    send.reset()
  }

  return {
    amountText,
    balance: sellLimit.balance,
    // A new amount makes the old quote and its transaction wrong, so they go.
    changeAmount: (text: string) => {
      clear()
      setTyped(cleanAmountInput(text))
    },
    // The whole balance, for a sell that closes the position.
    fillMax: () => {
      if (sellLimit.balance === null) return
      clear()
      setTyped(maxAmountText(sellLimit.balance))
    },
    canQuote: isSwapAmount(amountText) && !overBalance && !sellLimit.loading && !quote.isPending,
    insufficient,
    isRefused: refused !== null,
    overBalance,
    quote,
    requestQuote,
    secondsLeft,
    send,
    shownQuote,
    spendBalance: spend.balance,
    // The clock is read again here, not only at the last render: a quote that ran out a moment ago is not signed.
    sign: () => {
      if (quote.data === undefined || quote.data.transaction === null || insufficient || spend.loading) return
      if (quoteSecondsLeft(quote.data.ttlSeconds, quote.data.arrivedAt, performance.now()) === 0) {
        recheck((count) => count + 1)
        return
      }
      send.mutate(quote.data)
    },
  }
}
