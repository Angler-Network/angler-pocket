import { Button } from 'heroui-native/button'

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
  http: { title: 'Something went wrong', description: 'The server could not load this portfolio.' },
}

type PortfolioUiErrorProps = {
  error: ApiError
  onRetry: () => void
}

export function PortfolioUiError({ error, onRetry }: PortfolioUiErrorProps) {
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
        icon="cloud-offline-outline"
        title={title}
      />
    </Card>
  )
}
