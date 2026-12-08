import { decimalAmountSchema } from '@angler-pocket/shared'

/** True when the text is a positive plain decimal number, as the backend accepts it. */
export function isSwapAmount(text: string): boolean {
  return decimalAmountSchema.safeParse(text).success && Number(text) > 0
}

/** Keeps what a decimal keypad can send: digits and one point. A comma, as some keyboards send, becomes a point. */
export function cleanAmountInput(text: string): string {
  const [whole = '', ...rest] = text
    .replace(',', '.')
    .replace(/[^\d.]/g, '')
    .split('.')
  return rest.length === 0 ? whole : `${whole}.${rest.join('')}`
}
