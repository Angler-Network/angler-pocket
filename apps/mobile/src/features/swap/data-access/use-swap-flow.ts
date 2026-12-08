import type { AfterHoursItem, SwapSide } from '@angler-pocket/shared'
import { useState } from 'react'

import { SWAP_CLOCK_MS } from '@/config'
import { useNow } from '@/features/shell/data-access/use-now'
import { useSendSwap } from '@/features/swap/data-access/use-send-swap'
import { useSwapQuote } from '@/features/swap/data-access/use-swap-quote'
import { cleanAmountInput, isSwapAmount } from '@/features/swap/util/amount-input'

const MS_PER_SECOND = 1000

/** The steps of one swap: type an amount, get a quote, sign it in the wallet. `wallet` is the address that signs. */
export function useSwapFlow(item: AfterHoursItem, side: SwapSide, wallet: string) {
  const [amountText, setAmountText] = useState('')
  const quote = useSwapQuote()
  const send = useSendSwap()
  const now = useNow(SWAP_CLOCK_MS)

  const requestQuote = () => {
    send.reset()
    quote.mutate({ taker: wallet, mint: item.token.mint, side, amount: amountText })
  }

  return {
    amountText,
    // A new amount makes the old quote and its transaction wrong, so they go.
    changeAmount: (text: string) => {
      quote.reset()
      send.reset()
      setAmountText(cleanAmountInput(text))
    },
    canQuote: isSwapAmount(amountText) && !quote.isPending,
    expired: quote.data !== undefined && Date.parse(quote.data.expiresAt) <= now,
    quote,
    requestQuote,
    secondsLeft:
      quote.data === undefined ? 0 : Math.max(0, Math.ceil((Date.parse(quote.data.expiresAt) - now) / MS_PER_SECOND)),
    send,
    sign: () => {
      if (quote.data !== undefined) send.mutate(quote.data)
    },
  }
}
