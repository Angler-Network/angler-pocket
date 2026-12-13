import type { SwapSide } from '@angler-pocket/shared'

import { formatAmount } from '../../../lib/format'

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
  /** The button that opens the wallet is the only live one; the others only say why it is off, or ask for a new quote. */
  kind: 'sign' | 'off' | 'refresh'
}

type TradeButtonInput = {
  hasQuote: boolean
  /** What the wallet lacks to pay: the amount that is spent, its symbol and whether it is a dollar stablecoin. Null when the wallet can pay, or when that is not known. */
  needs: { amount: number; symbol: string; kind: 'token' | 'cash' } | null
  expired: boolean
  /** The router refused a trade that the wallet can pay for: asking again is the only thing left to do. */
  unfilled: boolean
  isDemo: boolean
  isSigning: boolean
}

/** The button under the quote, or null while there is nothing to confirm. The label of an off button says why it is off. */
export function tradeButton({
  expired,
  hasQuote,
  isDemo,
  isSigning,
  needs,
  unfilled,
}: TradeButtonInput): TradeButton | null {
  if (needs !== null) return { label: `Needs ${formatAmount(needs.amount, needs.kind)} ${needs.symbol}`, kind: 'off' }
  if (unfilled) return { label: 'Could not fill this, try again', kind: 'refresh' }
  if (!hasQuote) return null
  if (isDemo) return { label: 'Demo mode: nothing is sent', kind: 'off' }
  if (expired) return { label: 'Quote expired, get a new one', kind: 'refresh' }
  return isSigning ? { label: 'Waiting for your wallet', kind: 'off' } : { label: 'Confirm in wallet', kind: 'sign' }
}
