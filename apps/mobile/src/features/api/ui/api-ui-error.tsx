import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { EmptyState } from '@/components/empty-state'
import type { ApiError } from '@/features/api/data-access/api-client'
import { errorCopy, isLoadFailure } from '@/features/api/util/error-copy'

type ApiUiErrorProps = {
  error: ApiError
  /** What did not load, as the start of the title: "News" gives "News did not load". */
  subject: string
  onRetry: () => void
}

/** The error tile of a block whose request failed: what did not load, the next step and one Try again. */
export function ApiUiError({ error, onRetry, subject }: ApiUiErrorProps) {
  const { title, description } = errorCopy(error, subject)

  return (
    <Card>
      <EmptyState
        action={
          <Button onPress={onRetry} size="lg" variant="outline">
            Try again
          </Button>
        }
        description={description}
        // The cloud with a slash is for a failure to get data; a refused amount or wallet is a problem with the request.
        icon={isLoadFailure(error) ? 'cloud-offline-outline' : 'alert-circle-outline'}
        title={title}
        tone="danger"
      />
    </Card>
  )
}
