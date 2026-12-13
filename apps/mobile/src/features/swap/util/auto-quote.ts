type AutoQuoteInput = {
  /** The amount in the field now. */
  amountText: string
  /** The amount once it has not changed for the debounce delay; it trails `amountText` while the user types. */
  settledText: string
  /** The amount is a number the wallet may spend, the balance it needs is known and no quote is on its way. */
  canQuote: boolean
  /** The amount of the quote on screen, on its way or refused; undefined when there is none. */
  askedFor: string | undefined
}

/**
 * The amount to ask a quote for now, or null: while the user is still typing, for an amount that cannot be quoted, and
 * for the amount that was already asked for. The last rule keeps a failed or refused quote from being asked for again
 * and again; the user asks again with the button.
 */
export function autoQuoteAmount({ amountText, askedFor, canQuote, settledText }: AutoQuoteInput): string | null {
  if (amountText !== settledText || !canQuote || amountText === askedFor) return null
  return amountText
}
