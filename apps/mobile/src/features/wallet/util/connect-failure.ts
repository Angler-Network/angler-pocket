import { classifyWalletError } from '../../swap/util/wallet-error'
import { formatError } from './format-error'

const NO_REASON = 'Unknown error occurred'

function isSessionDismissed(error: unknown, message: string) {
  const code = error !== null && typeof error === 'object' && 'code' in error ? String(error.code) : ''

  return (
    code === 'Session not established: Local association cancelled by user' ||
    message.includes('CancellationException') ||
    message.includes('Local association cancelled by user')
  )
}

/** One plain sentence for a wallet that failed to connect, or null when the user cancelled on purpose. */
export function connectFailureMessage(error: unknown): string | null {
  const reason = formatError(error)
  if (classifyWalletError(error, 'connect') === 'cancelled' || isSessionDismissed(error, reason)) return null
  return reason === NO_REASON ? 'The wallet could not connect. Try again.' : `The wallet could not connect: ${reason}`
}
