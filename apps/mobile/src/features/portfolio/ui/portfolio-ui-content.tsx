import type { Portfolio } from '@angler-pocket/shared'
import { View } from 'react-native'

import type { ApiError } from '@/features/api/data-access/api-client'
import { ApiUiError } from '@/features/api/ui/api-ui-error'
import { ApiUiStaleNote } from '@/features/api/ui/api-ui-stale-note'
import { LoadingState } from '@/components/loading-state'
import { PortfolioUiHoldingsList } from '@/features/portfolio/ui/portfolio-ui-holdings-list'
import { PortfolioUiSummary } from '@/features/portfolio/ui/portfolio-ui-summary'

type PortfolioUiContentProps = {
  /** The last good portfolio; it stays on screen when a refresh fails. */
  portfolio: Portfolio | undefined
  /** The latest failure, if any. */
  error: ApiError | null
  onRetry: () => void
}

export function PortfolioUiContent({ error, onRetry, portfolio }: PortfolioUiContentProps) {
  if (portfolio === undefined) {
    return error === null ? <LoadingState label="Loading portfolio" /> : <ApiUiError error={error} onRetry={onRetry} />
  }

  return (
    <View className="gap-5">
      {error === null ? null : <ApiUiStaleNote />}
      <PortfolioUiSummary portfolio={portfolio} />
      <PortfolioUiHoldingsList holdings={portfolio.holdings} />
    </View>
  )
}
