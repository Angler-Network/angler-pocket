import type { SwapSide } from '@angler-pocket/shared'

import { formatAmount } from '../../../lib/format/format'

/**
 * The line under the amount: what the wallet holds of what is spent. A wallet that holds too little is an expected state,
 * not an error, so the line says what to do in plain words and the screen shows no red. `held` is null while the balance is
 * not known (demo mode, or still loading).
 */
export function balanceNote({
  held,
  short,
  side,
  symbol,
}: {
  held: number | null
  short: boolean
  side: SwapSide
  symbol: string
}): string | null {
  if (held === null) return side === 'buy' ? `${symbol} only` : null
  // A buy spends the quote token, a dollar stablecoin: its balance keeps its cents.
  const balance = `Balance ${formatAmount(held, side === 'buy' ? 'cash' : 'token')} ${symbol}`
  if (side === 'sell') return short ? `${balance}. You cannot sell more than you hold.` : balance
  return short ? `${balance}. Add ${symbol} to buy.` : `${balance} · ${symbol} only`
}

export type TradeButton = {
  label: string
  /** The button that opens the wallet is the only live one; the others say why it is off, or ask for a new quote. */
  kind: 'sign' | 'off' | 'refresh'
}

type TradeButtonInput = {
  hasQuote: boolean
  /** A quote is on its way, or will be once the amount stops changing. */
  isQuoting: boolean
  /** The last quote did not load; the error card under the amount says why and offers to try again. */
  quoteFailed: boolean
  /** What the wallet lacks to pay: the amount that is spent, its symbol and whether it is a dollar stablecoin. Null when the wallet can pay, or when that is not known. */
  needs: { amount: number; symbol: string; kind: 'token' | 'cash' } | null
  expired: boolean
  /** The router refused a trade that the wallet can pay for: asking again is the only thing left to do. */
  unfilled: boolean
  isDemo: boolean
  isSigning: boolean
}

/**
 * The one button of the trade screen, pinned at the bottom. It is there from the start, so the screen does not jump when
 * the quote comes; the label of an off button says why it is off.
 */
export function tradeButton({
  expired,
  hasQuote,
  isDemo,
  isQuoting,
  isSigning,
  needs,
  quoteFailed,
  unfilled,
}: TradeButtonInput): TradeButton {
  if (needs !== null) return { label: `Needs ${formatAmount(needs.amount, needs.kind)} ${needs.symbol}`, kind: 'off' }
  if (unfilled) return { label: 'Could not fill this, try again', kind: 'refresh' }
  if (!hasQuote) {
    if (isQuoting) return { label: 'Getting a quote', kind: 'off' }
    return { label: quoteFailed ? 'No quote to confirm' : 'Enter an amount', kind: 'off' }
  }
  if (isDemo) return { label: 'Demo mode: nothing is sent', kind: 'off' }
  if (expired) return { label: 'Quote expired, get a new one', kind: 'refresh' }
  return isSigning ? { label: 'Waiting for your wallet', kind: 'off' } : { label: 'Confirm in wallet', kind: 'sign' }
}
