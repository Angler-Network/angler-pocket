import { classifyWalletError } from '../../swap/util/wallet-error'
import { formatError } from './format-error'

const NO_REASON = 'Unknown error occurred'
// The wallet adapter writes "<code>/<message>"; the code means nothing to the user.
const CODE_PREFIX = /^-?\d+\/\s*/

const CONNECT_CANCELLED_MESSAGE = 'Connection cancelled'

function isSessionDismissed(error: unknown, message: string) {
  const code = error !== null && typeof error === 'object' && 'code' in error ? String(error.code) : ''

  return (
    code === 'Session not established: Local association cancelled by user' ||
    message.includes('CancellationException') ||
    message.includes('Local association cancelled by user')
  )
}

/** True when the user declined the wallet sheet, or left the wallet before it opened. */
export function isConnectCancelled(error: unknown): boolean {
  return classifyWalletError(error, 'connect') === 'cancelled' || isSessionDismissed(error, formatError(error))
}

export type ConnectFailure = { kind: 'cancelled' | 'failed'; message: string }

/** One plain sentence for a wallet that did not connect. A cancelled sheet is not an error: the user did it on purpose. */
export function describeConnectFailure(error: unknown): ConnectFailure {
  if (isConnectCancelled(error)) return { kind: 'cancelled', message: CONNECT_CANCELLED_MESSAGE }
  const raw = formatError(error)
  const reason = raw.replace(CODE_PREFIX, '')
  return {
    kind: 'failed',
    message: raw === NO_REASON ? 'The wallet could not connect. Try again.' : `The wallet could not connect: ${reason}`,
  }
}
