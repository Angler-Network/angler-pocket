import { swap } from '@/config'

import { formatAmount } from '../../../../lib/format/format'

/** The quote token of a trade (USDC) is a dollar: its amounts keep their cents. */
export function amountKindOf(symbol: string): 'token' | 'cash' {
  return symbol === swap.quoteSymbol ? 'cash' : 'token'
}

/** "1,234.56 USDC" or "0.0782 NVDAx": an amount with its symbol. */
export function formatAmountWithSymbol(amount: number, symbol: string): string {
  return `${formatAmount(amount, amountKindOf(symbol))} ${symbol}`
}
