import { Button } from '@/components/button'

import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import type { ApiError } from '@/features/api/data-access/api-client'

const messages: Record<ApiError['kind'], { title: string; description: string }> = {
  network: { title: 'Cannot reach the server', description: 'Check your connection and try again.' },
  invalid_wallet: { title: 'Not a Solana address', description: 'This wallet address is not valid.' },
  upstream_unavailable: {
    title: 'Market data is unavailable',
    description: 'Our data provider did not answer. Try again in a moment.',
  },
  invalid_response: { title: 'Unexpected answer', description: 'The server sent data the app does not understand.' },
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
  http: { title: 'Something went wrong', description: 'The server could not load this data.' },
}

// The cloud with a slash is for a failure to get data; a refused amount or wallet is a problem with the request.
const CONNECTION_KINDS: ReadonlySet<ApiError['kind']> = new Set([
  'network',
  'upstream_unavailable',
  'invalid_response',
  'http',
])

type ApiUiErrorProps = {
  error: ApiError
  onRetry: () => void
}

export function ApiUiError({ error, onRetry }: ApiUiErrorProps) {
  const { title, description } = messages[error.kind]

  return (
    <Card>
      <EmptyState
        action={
          <Button onPress={onRetry} size="lg" variant="outline">
            Try again
          </Button>
        }
        description={description}
        icon={CONNECTION_KINDS.has(error.kind) ? 'cloud-offline-outline' : 'alert-circle-outline'}
        title={title}
      />
    </Card>
  )
}
