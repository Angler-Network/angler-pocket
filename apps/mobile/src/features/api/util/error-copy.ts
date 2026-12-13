import type { ApiError } from '@/features/api/data-access/api-client'

type ErrorCopy = { title: string; description: string }

type LoadKind = 'network' | 'timeout' | 'upstream_unavailable' | 'invalid_response' | 'http'

// A failure to get data: the title names what did not load, the line says what to do next.
const loadSteps: Record<LoadKind, string> = {
  network: 'Cannot reach the server. Check your connection and try again.',
  timeout: 'The server did not answer in time. Check your connection and try again.',
  upstream_unavailable: 'Our data provider did not answer. Try again in a moment.',
  invalid_response: 'The server sent data the app does not understand. Try again in a moment.',
  http: 'The server could not send it. Try again in a moment.',
}

// A request the server refused: the title says what is wrong with it.
const refusals: Record<Exclude<ApiError['kind'], LoadKind>, ErrorCopy> = {
  invalid_wallet: { title: 'Not a Solana address', description: 'This wallet address is not valid.' },
  invalid_swap: { title: 'Cannot trade this amount', description: 'Check the amount and try again.' },
  no_route: {
    title: 'No route for this trade',
    description: 'There is not enough liquidity to trade this amount right now. Try a smaller amount.',
  },
  unsupported_token: {
    title: 'This token cannot be traded here',
    description: 'It is not a tokenized stock this app lists, or its transfers take a fee or run extra code.',
  },
  busy: { title: 'Trades are busy', description: 'Too many trade requests right now. Try again in a minute.' },
  rate_limited: { title: 'Too many requests', description: 'Slow down a little. Try again in a minute.' },
  price_impact_too_high: {
    title: 'Price impact is too high',
    description: 'This amount would move the price too much. Try a smaller amount.',
  },
  insufficient_funds: {
    title: 'Not enough in your wallet',
    description: 'Your wallet does not hold enough of the token for this amount. Try a smaller amount.',
  },
  insufficient_sol: {
    title: 'Not enough SOL for the fee',
    description: 'Your wallet needs a little SOL for the network fee of this trade. Add some and try again.',
  },
  route_refused: {
    title: 'This trade would fail right now',
    description:
      'The route for this amount cannot be sent at the moment. Try again in a moment, or try a smaller amount.',
  },
}

function isLoadKind(kind: ApiError['kind']): kind is LoadKind {
  return kind in loadSteps
}

/** True when the data did not arrive, as opposed to a request the server refused. */
export function isLoadFailure(error: ApiError): boolean {
  return isLoadKind(error.kind)
}

/** The title and the line of an error tile: "News did not load" and the next step, or what is wrong with a request. */
export function errorCopy(error: ApiError, subject: string): ErrorCopy {
  if (isLoadKind(error.kind)) return { title: `${subject} did not load`, description: loadSteps[error.kind] }
  return refusals[error.kind]
}
