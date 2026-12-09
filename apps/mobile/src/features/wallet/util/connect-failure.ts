import { classifyWalletError } from '../../swap/util/wallet-error'
import { formatError } from './format-error'

const NO_REASON = 'Unknown error occurred'
// The wallet adapter writes "<code>/<message>"; the code means nothing to the user.
const CODE_PREFIX = /^-?\d+\/\s*/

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
  const raw = formatError(error)
  const reason = raw.replace(CODE_PREFIX, '')
  if (classifyWalletError(error, 'connect') === 'cancelled' || isSessionDismissed(error, raw)) return null
  return raw === NO_REASON ? 'The wallet could not connect. Try again.' : `The wallet could not connect: ${reason}`
}
