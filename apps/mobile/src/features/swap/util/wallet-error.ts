export class FeePayerMismatchError extends Error {
  constructor() {
    super('the transaction is not for the connected wallet')
    this.name = 'FeePayerMismatchError'
  }
}

export type WalletErrorKind = 'cancelled' | 'wrong_wallet' | 'other'

// Codes of the Mobile Wallet Adapter protocol: the wallet answers ERROR_NOT_SIGNED (-3) when the user declines, and the
// session answers ERROR_ASSOCIATION_CANCELLED when the user leaves the wallet app before it opens.
const MWA_NOT_SIGNED = -3
const MWA_ASSOCIATION_CANCELLED = 'ERROR_ASSOCIATION_CANCELLED'

/** What went wrong in the wallet, from the structure of the error and never from its text. */
export function classifyWalletError(error: unknown): WalletErrorKind {
  if (error instanceof FeePayerMismatchError) return 'wrong_wallet'
  const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
  return code === MWA_NOT_SIGNED || code === MWA_ASSOCIATION_CANCELLED ? 'cancelled' : 'other'
}

/** The message for the user; a cancelled prompt has none, because the user did it on purpose. */
export function walletErrorMessage(kind: WalletErrorKind): string | null {
  if (kind === 'cancelled') return null
  if (kind === 'wrong_wallet') return 'The wallet that answered is not the wallet of this swap. Nothing was signed.'
  return 'The swap was not sent. Check your wallet and try again with a new quote.'
}
